import { Game, GameFramework } from "./index.js";

class Rectangle {
    private x: number;
    private y: number;
    private color: string;
    private speed: number;

    public constructor(x: number, y: number, color: string, speed: number) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.speed = speed;
    }

    public update(deltaTime: number): void {
        // Einfache Bewegung nach rechts
        this.x += this.speed * deltaTime;
    }

    public render(ctx: CanvasRenderingContext2D): void {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, 50, 50);
    }
}

class MyGame extends Game {
    private rect1!: Rectangle;
    private rect2!: Rectangle;

    init(): void {
        // Zwei Rechtecke mit unterschiedlichen Startpunkten, Farben und Geschwindigkeiten
        this.rect1 = new Rectangle(50, 100, "green", 100);
        this.rect2 = new Rectangle(200, 300, "red", 150);
    }

    update(deltaTime: number): void {
        this.rect1.update(deltaTime);
        this.rect2.update(deltaTime);
    }

    render(ctx: CanvasRenderingContext2D): void {
        ctx.clearRect(0, 0, 800, 600); // Canvas leeren
        this.rect1.render(ctx);
        this.rect2.render(ctx);
    }
}

const game = new MyGame();
const framework = new GameFramework(game, 800, 600, "canvas");
framework.start();
