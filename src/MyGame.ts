import { Game, GameFramework } from "./index.js";

const SCREEN_WIDTH = 800;
const SCREEN_HEIGHT = 600;

interface RGB {
    r: number;
    g: number;
    b: number;
}

const TILE_COLORS: Record<number, RGB> = {
    1: { r: 200, g: 50, b: 50 },   // Red Wall
    2: { r: 50, g: 180, b: 80 },   // Green Wall
    3: { r: 50, g: 140, b: 230 },  // Blue Story Terminal
    4: { r: 255, g: 105, b: 180 }, // Pink Sliding Door
    5: { r: 245, g: 190, b: 40 },  // Gold Escape Elevator
};

const STORY_LOGS: string[] = [
    "LOG #1 [SECURITY]: Sector 9 containment failed at 03:14. Elevator overrides require 3 decryption keys.",
    "LOG #2 [RESEARCH]: The complex shifts every cycle. Follow the pink airlocks deeper into the facility.",
    "LOG #3 [OVERSEER]: Decryption complete! Escape Elevator clearance granted. Find the Gold Elevator!",
];
// 0 = Empty, 1 = Red Wall, 2 = Green Wall, 3 = Blue Terminal, 4 = Pink Door, 5 = Escape Elevator
function createMap(): number[][] {
    const roomsPerSide = 9; // 9x9 grid of rooms (81 rooms)
    const roomSize = 6;
    const mapSize = roomsPerSide * roomSize + 1;

    const map: number[][] = [];
    for (let r = 0; r < mapSize; r++) {
        const row: number[] = [];
        for (let c = 0; c < mapSize; c++) {
            row.push(1);
        }
        map.push(row);
    }

    // Carve out all 81 rooms
    for (let rr = 0; rr < roomsPerSide; rr++) {
        for (let rc = 0; rc < roomsPerSide; rc++) {
            const startR = rr * roomSize + 1;
            const startC = rc * roomSize + 1;
            const wallType = (rr + rc) % 2 === 0 ? 1 : 2;

            for (let r = startR - 1; r <= startR + roomSize - 1; r++) {
                for (let c = startC - 1; c <= startC + roomSize - 1; c++) {
                    if (
                        r === startR - 1 ||
                        r === startR + roomSize - 1 ||
                        c === startC - 1 ||
                        c === startC + roomSize - 1
                    ) {
                        map[r][c] = wallType;
                    } else {
                        map[r][c] = 0;
                    }
                }
            }
        }
    }

    // 50% chance to spawn a Pink Door (4) on shared walls between rooms
    for (let rr = 0; rr < roomsPerSide; rr++) {
        for (let rc = 0; rc < roomsPerSide; rc++) {
            const centerR = rr * roomSize + Math.floor(roomSize / 2);
            const centerC = rc * roomSize + Math.floor(roomSize / 2);
            let doorsPlaced = 0;

            if (rc < roomsPerSide - 1 && Math.random() < 0.5) {
                map[centerR][(rc + 1) * roomSize] = 4;
                doorsPlaced++;
            }

            if (rr < roomsPerSide - 1 && Math.random() < 0.5) {
                map[(rr + 1) * roomSize][centerC] = 4;
                doorsPlaced++;
            }

            // Guarantee at least 1 exit door per room
            if (doorsPlaced === 0) {
                if (rc < roomsPerSide - 1 && (rr === roomsPerSide - 1 || Math.random() < 0.5)) {
                    map[centerR][(rc + 1) * roomSize] = 4;
                } else if (rr < roomsPerSide - 1) {
                    map[(rr + 1) * roomSize][centerC] = 4;
                }
            }
        }
    }

    // Find all rooms actually reachable from starting room (0,0) via BFS
    const visited = new Set<string>(["0,0"]);
    const queue: Array<{ rr: number; rc: number; dist: number }> = [{ rr: 0, rc: 0, dist: 0 }];
    const candidates: Array<{ rr: number; rc: number; dist: number }> = [];

    while (queue.length > 0) {
        const curr = queue.shift()!;
        if (curr.dist >= 3) {
            candidates.push(curr); //enqueue rooms that are at least 3 doors away for potential elevator placement
        }

        const centerR = curr.rr * roomSize + Math.floor(roomSize / 2);
        const centerC = curr.rc * roomSize + Math.floor(roomSize / 2);

        const neighbors = [
            { nr: curr.rr - 1, nc: curr.rc, doorR: curr.rr * roomSize, doorC: centerC },
            { nr: curr.rr + 1, nc: curr.rc, doorR: (curr.rr + 1) * roomSize, doorC: centerC },
            { nr: curr.rr, nc: curr.rc - 1, doorR: centerR, doorC: curr.rc * roomSize },
            { nr: curr.rr, nc: curr.rc + 1, doorR: centerR, doorC: (curr.rc + 1) * roomSize },
        ];

        for (const n of neighbors) {
            if (n.nr >= 0 && n.nr < roomsPerSide && n.nc >= 0 && n.nc < roomsPerSide) {
                const key = n.nr + "," + n.nc;
                if (!visited.has(key) && map[n.doorR][n.doorC] === 4) {
                    visited.add(key);
                    queue.push({ rr: n.nr, rc: n.nc, dist: curr.dist + 1 });
                }
            }
        }
    }

    const allReachable = Array.from(visited)
        .filter((k) => k !== "0,0")
        .map((k) => {
            const parts = k.split(",").map(Number);
            return { rr: parts[0], rc: parts[1], dist: 1 };
        });

    const pool = candidates.length > 0 ? candidates : allReachable;
    const chosen = pool[Math.floor(Math.random() * pool.length)] ?? { rr: 0, rc: 1, dist: 1 };
    const exitStartR = chosen.rr * roomSize + 1;
    const exitStartC = chosen.rc * roomSize + 1;

    // Place 1 Gold Escape Elevator (5)
    if (map[exitStartR + roomSize - 1][exitStartC + 2] !== 4) {
        map[exitStartR + roomSize - 1][exitStartC + 2] = 5;
    } else {
        map[exitStartR - 1][exitStartC + 2] = 5;
    }

    // Place exactly 5 Blue Story Terminals (3) in random reachable rooms
    const terminalRooms = allReachable.filter(
        (room) => !(room.rr === chosen.rr && room.rc === chosen.rc)
    );
    for (let i = terminalRooms.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = terminalRooms[i];
        terminalRooms[i] = terminalRooms[j];
        terminalRooms[j] = temp;
    }

    const terminalCount = Math.min(5, terminalRooms.length);
    for (let i = 0; i < terminalCount; i++) {
        const tr = terminalRooms[i];
        const tStartR = tr.rr * roomSize + 1;
        const tStartC = tr.rc * roomSize + 1;

        if (map[tStartR - 1][tStartC + 2] !== 4) {
            map[tStartR - 1][tStartC + 2] = 3;
        } else if (map[tStartR + roomSize - 1][tStartC + 2] !== 4) {
            map[tStartR + roomSize - 1][tStartC + 2] = 3;
        } else if (map[tStartR + 2][tStartC - 1] !== 4) {
            map[tStartR + 2][tStartC - 1] = 3;
        } else if (map[tStartR + 2][tStartC + roomSize - 1] !== 4) {
            map[tStartR + 2][tStartC + roomSize - 1] = 3;
        }
    }

    return map;
}


let WORLD_MAP: number[][] = createMap();
const MAP_SIZE = WORLD_MAP.length;

interface DoorState {
    r: number;
    c: number;
    openAmount: number;
}

class MyGame extends Game {
    private playerX = 3.5;
    private playerY = 3.5;
    private dirX = 1;
    private dirY = 0;
    private planeX = 0;
    private planeY = 0.66;

    private keys: Record<string, boolean> = {};
    private doors: Map<string, DoorState> = new Map();

    private showTutorial = true;
    private collectedTerminals: Set<string> = new Set();
    private activeMessage = "";
    private messageTimer = 0;
    private elapsedTime = 0;
    private escaped = false;
    private promptText = "";

    constructor() {
        super();
        window.addEventListener("keydown", (e) => {
            this.keys[e.code] = true;

            if (this.showTutorial && (e.code === "KeyX" || e.code === "Enter" || e.code === "Escape")) {
                this.closeTutorial();
                return;
            }

            if (e.code === "KeyE" && !this.escaped && !this.showTutorial) {
                this.handleInteract();
            }

            if (e.code === "KeyR" && this.escaped) {
                this.resetRun();
            }
        });

        window.addEventListener("keyup", (e) => {
            this.keys[e.code] = false;
        });

        window.addEventListener("click", (e) => {
            if (!this.showTutorial) return;

            const canvas = document.getElementById("canvas") as HTMLCanvasElement | null;
            if (!canvas) return;

            const rect = canvas.getBoundingClientRect();
            const scaleX = SCREEN_WIDTH / rect.width;
            const scaleY = SCREEN_HEIGHT / rect.height;
            const clickX = (e.clientX - rect.left) * scaleX;
            const clickY = (e.clientY - rect.top) * scaleY;

            if (clickX >= 660 && clickX <= 700 && clickY >= 90 && clickY <= 130) {
                this.closeTutorial();
            }
        });
    }


    init(): void {
        this.setupDoors();
    }

    private setupDoors(): void {
        this.doors.clear();
        for (let r = 0; r < MAP_SIZE; r++) {
            for (let c = 0; c < MAP_SIZE; c++) {
                if (WORLD_MAP[r][c] === 4) {
                    this.doors.set(r + "," + c, { r, c, openAmount: 0 });
                }
            }
        }
    }

    private closeTutorial(): void {
        this.showTutorial = false;
        this.activeMessage = "Find 3 Blue Story Terminals to unlock the Gold Escape Elevator!";
        this.messageTimer = 6.0;
    }

    private resetRun(): void {
        WORLD_MAP = createMap();
        this.setupDoors();
        this.playerX = 3.5;
        this.playerY = 3.5;
        this.dirX = 1;
        this.dirY = 0;
        this.planeX = 0;
        this.planeY = 0.66;
        this.collectedTerminals.clear();
        this.elapsedTime = 0;
        this.escaped = false;
        this.activeMessage = "New cycle initialized. Find 3 Blue Story Terminals!";
        this.messageTimer = 5.0;
    }

    private getTargetTile(): { tile: number; key: string } | null {
        const checkX = Math.floor(this.playerX + this.dirX * 1.3);
        const checkY = Math.floor(this.playerY + this.dirY * 1.3);
        if (checkX < 0 || checkX >= MAP_SIZE || checkY < 0 || checkY >= MAP_SIZE) {
            return null;
        }
        return { tile: WORLD_MAP[checkX][checkY], key: checkX + "," + checkY };
    }

    private handleInteract(): void {
        const target = this.getTargetTile();
        if (!target) return;

        if (target.tile === 3) {
            if (this.collectedTerminals.has(target.key)) {
                this.activeMessage = "Terminal already downloaded. Search other rooms for remaining logs!";
                this.messageTimer = 4.0;
            } else if (this.collectedTerminals.size < 3) {
                const logIndex = this.collectedTerminals.size;
                this.collectedTerminals.add(target.key);
                this.activeMessage = STORY_LOGS[logIndex];
                this.messageTimer = 8.0;
            } else {
                this.activeMessage = "All 3 logs acquired! Search the facility for the Gold Escape Elevator!";
                this.messageTimer = 5.0;
            }
        }

        if (target.tile === 5) {
            if (this.collectedTerminals.size >= 3) {
                this.escaped = true;
            } else {
                const remaining = 3 - this.collectedTerminals.size;
                this.activeMessage = "ACCESS DENIED: " + remaining + " more Blue Story Log(s) required to unlock elevator!";
                this.messageTimer = 5.0;
            }
        }
    }

    private isWalkable(x: number, y: number): boolean {
        const mapX = Math.floor(x);
        const mapY = Math.floor(y);
        if (mapX < 0 || mapX >= MAP_SIZE || mapY < 0 || mapY >= MAP_SIZE) {
            return false;
        }

        const tile = WORLD_MAP[mapX][mapY];
        if (tile === 0) return true;
        if (tile === 4) {
            const door = this.doors.get(mapX + "," + mapY);
            return door !== undefined && door.openAmount > 0.7;
        }
        return false;
    }

    update(deltaTime: number): void {
        if (this.showTutorial || this.escaped) return;

        this.elapsedTime += deltaTime;

        if (this.messageTimer > 0) {
            this.messageTimer = Math.max(0, this.messageTimer - deltaTime);
        }

        const target = this.getTargetTile();
        if (target?.tile === 3) {
            this.promptText = this.collectedTerminals.has(target.key)
                ? "[TERMINAL ALREADY READ]"
                : "Press [E] to Download Story Log";
        } else if (target?.tile === 5) {
            this.promptText = this.collectedTerminals.size >= 3
                ? "Press [E] to Board Escape Elevator!"
                : "LOCKED (" + this.collectedTerminals.size + "/3 Logs Collected)";
        } else {
            this.promptText = "";
        }

        const moveSpeed = 3.8 * deltaTime;
        const rotSpeed = 2.5 * deltaTime;

        for (const door of this.doors.values()) {
            const dist = Math.hypot(this.playerX - (door.r + 0.5), this.playerY - (door.c + 0.5));
            if (dist < 2.2) {
                door.openAmount = Math.min(1, door.openAmount + 2.2 * deltaTime);
            } else {
                door.openAmount = Math.max(0, door.openAmount - 1.5 * deltaTime);
            }
        }

        if (this.keys["KeyW"]) {
            if (this.isWalkable(this.playerX + this.dirX * moveSpeed, this.playerY)) {
                this.playerX += this.dirX * moveSpeed;
            }
            if (this.isWalkable(this.playerX, this.playerY + this.dirY * moveSpeed)) {
                this.playerY += this.dirY * moveSpeed;
            }
        }
        if (this.keys["KeyS"]) {
            if (this.isWalkable(this.playerX - this.dirX * moveSpeed, this.playerY)) {
                this.playerX -= this.dirX * moveSpeed;
            }
            if (this.isWalkable(this.playerX, this.playerY - this.dirY * moveSpeed)) {
                this.playerY -= this.dirY * moveSpeed;
            }
        }

        if (this.keys["KeyA"]) {
            const strafeX = this.dirY;
            const strafeY = -this.dirX;
            if (this.isWalkable(this.playerX + strafeX * moveSpeed, this.playerY)) {
                this.playerX += strafeX * moveSpeed;
            }
            if (this.isWalkable(this.playerX, this.playerY + strafeY * moveSpeed)) {
                this.playerY += strafeY * moveSpeed;
            }
        }
        if (this.keys["KeyD"]) {
            const strafeX = -this.dirY;
            const strafeY = this.dirX;
            if (this.isWalkable(this.playerX + strafeX * moveSpeed, this.playerY)) {
                this.playerX += strafeX * moveSpeed;
            }
            if (this.isWalkable(this.playerX, this.playerY + strafeY * moveSpeed)) {
                this.playerY += strafeY * moveSpeed;
            }
        }

        if (this.keys["ArrowRight"] || this.keys["ArrowLeft"]) {
            const angle = this.keys["ArrowRight"] ? rotSpeed : -rotSpeed;

            const oldDirX = this.dirX;
            this.dirX = this.dirX * Math.cos(angle) - this.dirY * Math.sin(angle);
            this.dirY = oldDirX * Math.sin(angle) + this.dirY * Math.cos(angle);

            const oldPlaneX = this.planeX;
            this.planeX = this.planeX * Math.cos(angle) - this.planeY * Math.sin(angle);
            this.planeY = oldPlaneX * Math.sin(angle) + this.planeY * Math.cos(angle);
        }
    }

    private formatTime(seconds: number): string {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        const ms = Math.floor((seconds % 1) * 100);
        return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0") + "." + String(ms).padStart(2, "0");
    }

    render(ctx: CanvasRenderingContext2D): void {
        if (this.escaped) {
            ctx.fillStyle = "#0d0d14";
            ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

            ctx.strokeStyle = "#f5be28";
            ctx.lineWidth = 4;
            ctx.strokeRect(80, 90, SCREEN_WIDTH - 160, SCREEN_HEIGHT - 180);

            ctx.fillStyle = "#f5be28";
            ctx.font = "bold 36px monospace";
            ctx.textAlign = "center";
            ctx.fillText("ELEVATOR ASCENDING...", SCREEN_WIDTH / 2, 175);

            ctx.fillStyle = "#ffffff";
            ctx.font = "22px monospace";
            ctx.fillText("SECTOR 9 ESCAPE COMPLETE", SCREEN_WIDTH / 2, 235);

            ctx.fillStyle = "#50b450";
            ctx.font = "bold 28px monospace";
            ctx.fillText("FINAL TIME: " + this.formatTime(this.elapsedTime), SCREEN_WIDTH / 2, 305);

            ctx.fillStyle = "#328ce6";
            ctx.font = "18px monospace";
            ctx.fillText("STORY LOGS RECOVERED: 3 / 3", SCREEN_WIDTH / 2, 355);

            ctx.fillStyle = "#aaaaaa";
            ctx.font = "18px monospace";
            ctx.fillText("Press [R] to Generate a New Labyrinth", SCREEN_WIDTH / 2, 440);
            ctx.textAlign = "left";
            return;
        }

        ctx.fillStyle = "#181825";
        ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT / 2);
        ctx.fillStyle = "#2b2b36";
        ctx.fillRect(0, SCREEN_HEIGHT / 2, SCREEN_WIDTH, SCREEN_HEIGHT / 2);

        for (let x = 0; x < SCREEN_WIDTH; x++) {
            const cameraX = (2 * x) / SCREEN_WIDTH - 1;
            const rayDirX = this.dirX + this.planeX * cameraX;
            const rayDirY = this.dirY + this.planeY * cameraX;

            let mapX = Math.floor(this.playerX);
            let mapY = Math.floor(this.playerY);

            const deltaDistX = rayDirX === 0 ? 1e30 : Math.abs(1 / rayDirX);
            const deltaDistY = rayDirY === 0 ? 1e30 : Math.abs(1 / rayDirY);

            let stepX = 0;
            let stepY = 0;
            let sideDistX = 0;
            let sideDistY = 0;

            if (rayDirX < 0) {
                stepX = -1;
                sideDistX = (this.playerX - mapX) * deltaDistX;
            } else {
                stepX = 1;
                sideDistX = (mapX + 1.0 - this.playerX) * deltaDistX;
            }

            if (rayDirY < 0) {
                stepY = -1;
                sideDistY = (this.playerY - mapY) * deltaDistY;
            } else {
                stepY = 1;
                sideDistY = (mapY + 1.0 - this.playerY) * deltaDistY;
            }

            let hit = 0 as number;
            let side = 0;
            let perpWallDist = 0;

            while (hit === 0) {
                if (sideDistX < sideDistY) {
                    sideDistX += deltaDistX;
                    mapX += stepX;
                    side = 0;
                } else {
                    sideDistY += deltaDistY;
                    mapY += stepY;
                    side = 1;
                }

                if (mapX < 0 || mapX >= MAP_SIZE || mapY < 0 || mapY >= MAP_SIZE) {
                    hit = 1;
                    perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
                    break;
                }

                const tile = WORLD_MAP[mapX][mapY];
                if (tile > 0 && tile !== 4) {
                    hit = tile;
                    perpWallDist = side === 0 ? sideDistX - deltaDistX : sideDistY - deltaDistY;
                } else if (tile === 4) {
                    const door = this.doors.get(mapX + "," + mapY);
                    const openAmount = door ? door.openAmount : 0;
                    const distToMid = side === 0
                        ? sideDistX - deltaDistX * 0.5
                        : sideDistY - deltaDistY * 0.5;

                    if (side === 0 && distToMid < sideDistY) {
                        const wallY = this.playerY + distToMid * rayDirY;
                        const texX = wallY - Math.floor(wallY);
                        if (texX >= openAmount) {
                            hit = 4;
                            perpWallDist = distToMid;
                        }
                    } else if (side === 1 && distToMid < sideDistX) {
                        const wallX = this.playerX + distToMid * rayDirX;
                        const texX = wallX - Math.floor(wallX);
                        if (texX >= openAmount) {
                            hit = 4;
                            perpWallDist = distToMid;
                        }
                    }
                }
            }

            if (perpWallDist <= 0.01) perpWallDist = 0.01;
            const lineHeight = Math.floor(SCREEN_HEIGHT / perpWallDist);
            const drawStart = Math.max(0, -lineHeight / 2 + SCREEN_HEIGHT / 2);
            const drawEnd = Math.min(SCREEN_HEIGHT - 1, lineHeight / 2 + SCREEN_HEIGHT / 2);

            const shade = Math.max(0.2, 1 - perpWallDist / 12) * (side ? 0.75 : 1);
            const color = TILE_COLORS[hit] ?? { r: 200, g: 50, b: 50 };

            ctx.fillStyle = "rgb(" + Math.floor(color.r * shade) + "," + Math.floor(color.g * shade) + "," + Math.floor(color.b * shade) + ")";
            ctx.fillRect(x, drawStart, 1, drawEnd - drawStart);
        }

        // Top HUD Bar
        ctx.fillStyle = "rgba(10, 10, 18, 0.8)";
        ctx.fillRect(0, 0, SCREEN_WIDTH, 42);

        const roomR = Math.floor((this.playerX - 1) / 6);
        const roomC = Math.floor((this.playerY - 1) / 6);

        ctx.fillStyle = "#328ce6";
        ctx.font = "bold 16px monospace";
        ctx.fillText("LOGS: " + this.collectedTerminals.size + " / 3", 20, 27);

        ctx.fillStyle = "#cccccc";
        ctx.fillText("SECTOR: (" + roomR + ", " + roomC + ")", 320, 27);

        ctx.fillStyle = "#f5be28";
        ctx.textAlign = "right";
        ctx.fillText("TIME: " + this.formatTime(this.elapsedTime), SCREEN_WIDTH - 20, 27);
        ctx.textAlign = "left";

        // Center Interaction Prompt
        if (this.promptText && !this.showTutorial) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.75)";
            ctx.fillRect(SCREEN_WIDTH / 2 - 210, SCREEN_HEIGHT / 2 + 40, 420, 36);
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 16px monospace";
            ctx.textAlign = "center";
            ctx.fillText(this.promptText, SCREEN_WIDTH / 2, SCREEN_HEIGHT / 2 + 63);
            ctx.textAlign = "left";
        }

        // Bottom Story Log Box
        if (this.messageTimer > 0 && this.activeMessage && !this.showTutorial) {
            ctx.fillStyle = "rgba(10, 15, 28, 0.9)";
            ctx.fillRect(20, SCREEN_HEIGHT - 85, SCREEN_WIDTH - 40, 65);
            ctx.strokeStyle = "#328ce6";
            ctx.lineWidth = 2;
            ctx.strokeRect(20, SCREEN_HEIGHT - 85, SCREEN_WIDTH - 40, 65);

            ctx.fillStyle = "#e0f0ff";
            ctx.font = "14px monospace";
            ctx.fillText(this.activeMessage, 35, SCREEN_HEIGHT - 48);
        }

        // Tutorial Briefing Overlay
        if (this.showTutorial) {
            ctx.fillStyle = "rgba(5, 8, 15, 0.85)";
            ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

            ctx.fillStyle = "#121624";
            ctx.fillRect(90, 80, 620, 440);
            ctx.strokeStyle = "#328ce6";
            ctx.lineWidth = 3;
            ctx.strokeRect(90, 80, 620, 440);

            // Clickable [X] button (x: 660..700, y: 90..130)
            ctx.fillStyle = "#c83232";
            ctx.fillRect(660, 90, 40, 40);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2;
            ctx.strokeRect(660, 90, 40, 40);

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 22px monospace";
            ctx.textAlign = "center";
            ctx.fillText("X", 680, 118);

            ctx.fillStyle = "#f5be28";
            ctx.font = "bold 26px monospace";
            ctx.fillText("SECTOR 9 // MISSION BRIEFING", SCREEN_WIDTH / 2, 135);

            ctx.textAlign = "left";
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 17px monospace";
            ctx.fillText("CONTROLS:", 130, 185);

            ctx.fillStyle = "#cccccc";
            ctx.font = "15px monospace";
            ctx.fillText("- [W / A / S / D]    Move & Strafe", 145, 212);
            ctx.fillText("- [LEFT / RIGHT]     Turn Camera", 145, 236);
            ctx.fillText("- [E]                Interact with Terminals & Elevator", 145, 260);

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 17px monospace";
            ctx.fillText("OBJECTIVE:", 130, 305);

            ctx.fillStyle = "#ff69b4";
            ctx.font = "15px monospace";
            ctx.fillText("[PINK DOORS]         Slide open automatically when you walk close.", 145, 332);

            ctx.fillStyle = "#328ce6";
            ctx.fillText("[BLUE TERMINALS]     Press [E] on 3 terminals to download logs.", 145, 360);

            ctx.fillStyle = "#f5be28";
            ctx.fillText("[GOLD ELEVATOR]      Hidden in a random room. Unlocks at 3/3 logs.", 145, 388);

            ctx.fillStyle = "#8899aa";
            ctx.font = "14px monospace";
            ctx.textAlign = "center";
            ctx.fillText("Click the red [X] in the top-right corner to start your run!", SCREEN_WIDTH / 2, 475);
            ctx.textAlign = "left";
        }
    }
}

const game = new MyGame();
const framework = new GameFramework(game, 800, 600, "canvas");
framework.start();
