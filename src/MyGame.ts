import { Game, GameFramework } from "./index.js";

export class MyGame extends Game {
    // Spieler (blaues Quadrat)
    private playerX: number = 375;
    private playerY: number = 275;
    private speed: number = 300;

    // Münze (roter Kreis)
    private coinX: number = 200;
    private coinY: number = 150;

    // Punktestand & Steuerung
    private score: number = 0;
    private keys: { [key: string]: boolean } = {};

    init(): void {
        // Tastendrücke merken
        window.addEventListener("keydown", (e) => this.keys[e.key] = true);
        window.addEventListener("keyup", (e) => this.keys[e.key] = false);
    }

    update(deltaTime: number): void {
        // 1. Spieler mit Pfeiltasten bewegen
        if (this.keys["ArrowLeft"]) this.playerX -= this.speed * deltaTime;
        if (this.keys["ArrowRight"]) this.playerX += this.speed * deltaTime;
        if (this.keys["ArrowUp"]) this.playerY -= this.speed * deltaTime;
        if (this.keys["ArrowDown"]) this.playerY += this.speed * deltaTime;

        // 2. Prüfen, ob Spieler die Münze berührt
        const dx = (this.playerX + 25) - this.coinX;
        const dy = (this.playerY + 25) - this.coinY;
        const distance = Math.sqrt(dx * dx + dy * dy);

        if (distance < 40) {
            this.score++;
            // Münze an neue zufällige Position setzen
            this.coinX = 50 + Math.random() * 700;
            this.coinY = 50 + Math.random() * 500;
        }
    }

    render(ctx: CanvasRenderingContext2D): void {
        // Bildschirm leeren
        ctx.clearRect(0, 0, 800, 600);

        // Spieler zeichnen (blaues Quadrat)
        ctx.fillStyle = "blue";
        ctx.fillRect(this.playerX, this.playerY, 50, 50);

        // Münze zeichnen (roter Kreis)
        ctx.fillStyle = "red";
        ctx.beginPath();
        ctx.arc(this.coinX, this.coinY, 15, 0, Math.PI * 2);
        ctx.fill();

        // Punktestand oben links anzeigen
        ctx.fillStyle = "black";
        ctx.font = "24px Arial";
        ctx.fillText(`Punkte: ${this.score}`, 20, 40);
    }
}

if (typeof document !== "undefined") {
    const game = new MyGame();
    const framework = new GameFramework(game, 800, 600, "canvas");
    framework.start();
} 
