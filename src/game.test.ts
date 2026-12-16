import { describe, it, expect } from "vitest";
import { MyGame } from "./MyGame.js";

describe("Münzsammel-Spiel Unit-Tests", () => {

    it("sollte den Spieler nach rechts bewegen, wenn ArrowRight gedrückt ist", () => {
        const game = new MyGame() as any;
        const startX = game.playerX; // 375

        // Taste "ArrowRight" simulieren
        game.keys["ArrowRight"] = true;

        // 1 Sekunde Spielzeit simulieren (speed ist 300)
        game.update(1);

        expect(game.playerX).toBe(startX + 300);
    });

    it("sollte den Punktestand erhöhen, wenn der Spieler die Münze berührt", () => {
        const game = new MyGame() as any;

        // Spieler direkt auf die Münze setzen (Münze liegt bei 200, 150)
        game.playerX = 175; // Mittelpunkt ist 175 + 25 = 200
        game.playerY = 125; // Mittelpunkt ist 125 + 25 = 150

        game.update(0.01);

        expect(game.score).toBe(1);
    });
}); 
