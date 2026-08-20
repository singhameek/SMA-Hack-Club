"use client";
import { useEffect, useRef } from "react";

export default function FlappyBirdPage() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
    }

    //GAME SETUP + LOOP
}, []);


return(
    <div className="min-h-screen flex items-center justify-center bg-sky-200">
        <canvas
            ref = {canvasRef}
            width={400}
            height={600}
            className="border-4 border-black bg-sky-300"
            />
    </div>
);
}

