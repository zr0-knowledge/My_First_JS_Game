import { Game, GameFramework } from "./index.js";
 
class Rectangle {
    public x: number;
    public y: number;
    public vx: number;
    public vy: number;
    private color: string;
 
    public constructor(x: number, y: number, vx: number, vy: number, color: string) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
    }
 
    public update(deltaTime: number): void {
        this.x += this.vx * deltaTime;
        this.y += this.vy * deltaTime;
 
        if (this.x <= 0 || this.x + 50 >= 800) this.vx = -this.vx;
        if (this.y <= 0 || this.y + 50 >= 600) this.vy = -this.vy;
    }
 
    public render(ctx: CanvasRenderingContext2D): void {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, 50, 50);
    }
}
 
class MyGame extends Game {
    private a: Rectangle = new Rectangle(0, 0, 100, 100, "red");
    private b: Rectangle = new Rectangle(400, 300, -150, 120, "blue");
    init(): void { }
 
    update(deltaTime: number): void {
        this.a.update(deltaTime);
        this.b.update(deltaTime);
 
        if (Math.abs(this.a.x - this.b.x) < 50 && Math.abs(this.a.y - this.b.y) < 50) {
            [this.a.vx, this.b.vx] = [this.b.vx, this.a.vx];
            [this.a.vy, this.b.vy] = [this.b.vy, this.a.vy];
        }
    }
 
    render(ctx: CanvasRenderingContext2D): void {
        // ctx.clearRect(0, 0, 800, 600);
        this.a.render(ctx);
        this.b.render(ctx);
    }
}
 
const game = new MyGame();
const framework = new GameFramework(game, 800, 600, "canvas");
framework.start();