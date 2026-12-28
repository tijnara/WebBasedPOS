// src/components/landing/refillSimPipes.jsx
import React from 'react';
import { Pipe3D } from './refillSim3DPrimitives';

const PIPE_COLORS = {
    rawPipe: '#f59e0b',
    rawPulse: '#fef08a',
    filteredPipe: '#10b981',
    filteredPulse: '#d1fae5',
    purePipe: '#38bdf8',
    purePulse: '#ffffff',
    drainPipe: '#ef4444',
    drainPulse: '#fecaca'
};

export default function RefillSimPipes({
                                           activeStep,
                                           isPlaying,
                                           isBackwashing,
                                           jugPhase,
                                           jugCx
                                       }) {
    const {
        rawPipe,
        rawPulse,
        filteredPipe,
        filteredPulse,
        purePipe,
        purePulse,
        drainPipe,
        drainPulse
    } = PIPE_COLORS;

    const isStepLinked = (...steps) => steps.includes(activeStep);

    return (
        <g>
            {/* 1A: Borehole Wellhead UP into Bladder Tank */}
            <Pipe3D
                d="M 76 344 L 76 288"
                color={rawPipe}
                pulseColor={rawPulse}
                active
                highlighted={isStepLinked(1)}
                isPlaying={isPlaying}
                thickness={8}
                packetDur="0.95s"
                packetCount={2}
                chevrons={[{ x: 76, y: 316, angle: -90 }]}
            />

            {/* 1B: Bladder Side-Tee -> Overhead into Raw Water Tank */}
            <Pipe3D
                d="M 102 184 L 124 184 L 124 118 L 170 118 L 170 138"
                color={rawPipe}
                pulseColor={rawPulse}
                active
                highlighted={isStepLinked(1, 2)}
                isPlaying={isPlaying}
                thickness={9}
                packetDur="1.65s"
                packetCount={2}
                chevrons={[
                    { x: 124, y: 150, angle: -90 },
                    { x: 147, y: 118, angle: 0 }
                ]}
            />

            {/* 2 -> 3: Raw Water Tank -> Wall Bulkhead -> Up Indoor Wall -> Sand FRP Tank */}
            <Pipe3D
                d="M 224 332 L 290 332 L 290 92 L 335 92"
                color={rawPipe}
                pulseColor={rawPulse}
                active
                highlighted={isStepLinked(2, 3)}
                isPlaying={isPlaying}
                thickness={9.5}
                packetDur="2.2s"
                packetCount={3}
                chevrons={[
                    { x: 242, y: 332, angle: 0 },
                    { x: 290, y: 212, angle: -90 },
                    { x: 314, y: 92, angle: 0 }
                ]}
            />

            {/* 3D Bolted Wall Bulkhead Flange */}
            <rect
                x="252"
                y="324"
                width="25"
                height="16"
                rx="3"
                fill="url(#stainless3D)"
                stroke="#0f172a"
                strokeWidth="1.2"
            />

            {/* 3 Internal Valve Manifold Jumpers (Sand <-> Carbon <-> Softener, reverses in Backwash) */}
            <Pipe3D
                d="M 357 92 L 389 92"
                color={isBackwashing ? drainPipe : rawPipe}
                pulseColor={isBackwashing ? drainPulse : rawPulse}
                active
                highlighted={isStepLinked(3) || isBackwashing}
                isPlaying={isPlaying}
                reverseFlow={isBackwashing}
                thickness={8}
                packetDur="0.75s"
                packetCount={1}
            />
            <Pipe3D
                d="M 411 92 L 443 92"
                color={isBackwashing ? drainPipe : filteredPipe}
                pulseColor={isBackwashing ? drainPulse : filteredPulse}
                active
                highlighted={isStepLinked(3) || isBackwashing}
                isPlaying={isPlaying}
                reverseFlow={isBackwashing}
                thickness={8}
                packetDur="0.75s"
                packetCount={1}
            />

            {/* 3 -> Backwash Sight-Glass Drain Line */}
            <Pipe3D
                d="M 335 102 L 304 102 L 304 432 L 494 432"
                color={drainPipe}
                pulseColor={drainPulse}
                active={isBackwashing}
                highlighted={isBackwashing}
                isPlaying={isPlaying && isBackwashing}
                thickness={8.5}
                packetDur="1.7s"
                packetCount={4}
                chevrons={[
                    { x: 304, y: 256, angle: 90 },
                    { x: 400, y: 432, angle: 0 }
                ]}
            />

            {/* 3 -> 4: Softener Outlet -> Down & Across into Pre-RO Housing #1 (10µm) */}
            <Pipe3D
                d="M 465 96 L 492 96 L 492 264 L 336 264 L 336 302"
                color={filteredPipe}
                pulseColor={filteredPulse}
                active={!isBackwashing}
                highlighted={isStepLinked(3, 4)}
                isPlaying={isPlaying}
                thickness={9}
                packetDur="2.1s"
                packetCount={3}
                chevrons={[
                    { x: 492, y: 180, angle: 90 },
                    { x: 416, y: 264, angle: 180 }
                ]}
            />

            {/* 4 -> 5: Pre-RO Housing #4 (1µm) -> Up into High-Pressure Pump & RO Membrane */}
            <Pipe3D
                d="M 473 308 L 518 308 L 518 136 L 544 136"
                color={filteredPipe}
                pulseColor={filteredPulse}
                active={!isBackwashing}
                highlighted={isStepLinked(4, 5)}
                isPlaying={isPlaying}
                thickness={9}
                packetDur="1.85s"
                packetCount={3}
                chevrons={[
                    { x: 498, y: 308, angle: 0 },
                    { x: 518, y: 222, angle: -90 }
                ]}
            />

            {/* HP Pump to RO Vessel High-Pressure Feed Jumper (High-Velocity) */}
            <Pipe3D
                d="M 594 132 L 606 132"
                color={filteredPipe}
                pulseColor="#ffffff"
                active={!isBackwashing}
                highlighted={isStepLinked(5)}
                isPlaying={isPlaying}
                thickness={8.5}
                packetDur="0.45s"
                packetCount={1}
            />

            {/* 5 -> Floor Drain: RO Reject Concentrate (Slower Brine Bleed) */}
            <Pipe3D
                d="M 656 150 L 656 396"
                color={drainPipe}
                pulseColor={drainPulse}
                active={!isBackwashing}
                highlighted={isStepLinked(5)}
                isPlaying={isPlaying}
                thickness={7.5}
                packetDur="2.3s"
                packetCount={2}
                chevrons={[
                    { x: 656, y: 192, angle: 90 },
                    { x: 656, y: 332, angle: 90 }
                ]}
            />

            {/* 5 -> 6: Pure RO Permeate -> Product Water Tank Sanitary Top Inlet */}
            <Pipe3D
                d="M 720 132 L 760 132 L 760 144"
                color={purePipe}
                pulseColor={purePulse}
                active={!isBackwashing}
                highlighted={isStepLinked(5, 6)}
                isPlaying={isPlaying}
                thickness={9}
                packetDur="1.05s"
                packetCount={2}
                chevrons={[{ x: 740, y: 132, angle: 0 }]}
            />

            {/* 6 -> 7A: Product Tank -> Booster Pump -> Post-RO Housing #1 (CB#2) */}
            <Pipe3D
                d="M 822 335 L 864 335 L 864 308 L 876 308"
                color={purePipe}
                pulseColor={purePulse}
                active={!isBackwashing}
                highlighted={isStepLinked(6, 7)}
                isPlaying={isPlaying}
                thickness={9}
                packetDur="1.2s"
                packetCount={2}
            />

            {/* 7B: Post-RO Housing #2 (1µm) -> Up into LEFT Inlet of UV Sterilizer */}
            <Pipe3D
                d="M 949 308 L 968 308 L 968 232 L 882 232 L 882 174"
                color={purePipe}
                pulseColor={purePulse}
                active={!isBackwashing}
                highlighted={isStepLinked(7)}
                isPlaying={isPlaying}
                thickness={9}
                packetDur="1.75s"
                packetCount={3}
                chevrons={[
                    { x: 968, y: 270, angle: -90 },
                    { x: 925, y: 232, angle: 180 },
                    { x: 882, y: 204, angle: -90 }
                ]}
            />

            {/* 7C -> 8: UV Sterilizer RIGHT Outlet -> Overhead Line -> Dispensing Nozzle */}
            <Pipe3D
                d={`M 956 148 L 956 112 L ${jugCx} 112 L ${jugCx} 160`}
                color={purePipe}
                pulseColor={purePulse}
                active={!isBackwashing}
                highlighted={isStepLinked(7, 8)}
                isPlaying={isPlaying && jugPhase === 'filling'}
                thickness={9.5}
                packetDur="1.45s"
                packetCount={3}
                chevrons={[
                    { x: 1012, y: 112, angle: 0 },
                    { x: jugCx, y: 136, angle: 90 }
                ]}
            />
        </g>
    );
}