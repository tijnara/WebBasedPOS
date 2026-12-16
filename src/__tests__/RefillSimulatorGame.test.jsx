import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import RefillSimulatorGame from '../components/landing/RefillSimulatorGame';

describe('RefillSimulatorGame Component', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  test('renders with default props and displays initial Step 1', () => {
    render(<RefillSimulatorGame />);

    expect(screen.getByText(/SEASIDE • Outdoors/i)).toBeInTheDocument();
    expect(screen.getByText(/Step 1: Deepwell & Pressurized Tank/i)).toBeInTheDocument();
    expect(screen.getByText(/TDS: 002 PPM/i)).toBeInTheDocument();
  });

  test('renders custom stationName and tdsLabel props', () => {
    render(
      <RefillSimulatorGame
        darkMode={false}
        stationName="BLUE WATER"
        tdsLabel="TDS: 005 PPM"
      />
    );

    expect(screen.getByText(/BLUE WATER • Outdoors/i)).toBeInTheDocument();
    expect(screen.getByText(/TDS: 005 PPM/i)).toBeInTheDocument();
  });

  test('toggles play and pause on button click', () => {
    render(<RefillSimulatorGame />);

    const playPauseBtn = screen.getByRole('button', { name: /pause simulation/i });
    expect(playPauseBtn).toBeInTheDocument();

    fireEvent.click(playPauseBtn);
    expect(screen.getByRole('button', { name: /play simulation/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /play simulation/i }));
    expect(screen.getByRole('button', { name: /pause simulation/i })).toBeInTheDocument();
  });

  test('navigates through steps with Next Step and Prev buttons', () => {
    render(<RefillSimulatorGame />);

    const nextBtn = screen.getByRole('button', { name: /next step/i });
    const prevBtn = screen.getByRole('button', { name: /prev/i });

    // Step 1 -> Step 2
    fireEvent.click(nextBtn);
    expect(screen.getByText(/Step 2: Raw Water Storage Tank/i)).toBeInTheDocument();

    // Step 2 -> Step 3
    fireEvent.click(nextBtn);
    expect(screen.getByText(/Step 3: 3 Green FRP Tanks/i)).toBeInTheDocument();

    // Step 3 -> Step 2
    fireEvent.click(prevBtn);
    expect(screen.getByText(/Step 2: Raw Water Storage Tank/i)).toBeInTheDocument();
  });

  test('clicking numbered step badges jumps directly to that step', () => {
    render(<RefillSimulatorGame />);

    const step8Badge = screen.getByRole('button', { name: /jump to step 8/i });
    fireEvent.click(step8Badge);

    expect(screen.getByText(/Step 8: Product Hose & 5-Gallon Green PET Jug/i)).toBeInTheDocument();
    expect(screen.getByText(/Refilling Counter/i)).toBeInTheDocument();

    const step5Badge = screen.getByRole('button', { name: /jump to step 5/i });
    fireEvent.click(step5Badge);

    expect(screen.getByText(/Step 5: High-Pressure Pump & RO Membrane/i)).toBeInTheDocument();
  });

  test('switches valve modes to Backwash and Fast Rinse, updating status badges', () => {
    render(<RefillSimulatorGame />);

    const backwashBtn = screen.getByRole('button', { name: /backwash/i });
    fireEvent.click(backwashBtn);

    expect(screen.getByText(/BACKWASHING/i)).toBeInTheDocument();
    expect(screen.getByText(/Step 3: 3 Green FRP Tanks/i)).toBeInTheDocument();

    const rinseBtn = screen.getByRole('button', { name: /fast rinse/i });
    fireEvent.click(rinseBtn);

    expect(screen.getByText(/BACKWASHING/i)).toBeInTheDocument();

    const serviceBtn = screen.getByRole('button', { name: /service \(filter\)/i });
    fireEvent.click(serviceBtn);

    expect(screen.getByText(/TDS: 002 PPM/i)).toBeInTheDocument();
  });

  test('reset button returns to step 1 and service mode', () => {
    render(<RefillSimulatorGame />);

    // Go to step 5 and backwash
    const step5Badge = screen.getByRole('button', { name: /jump to step 5/i });
    fireEvent.click(step5Badge);
    const backwashBtn = screen.getByRole('button', { name: /backwash/i });
    fireEvent.click(backwashBtn);

    expect(screen.getByText(/Step 3: 3 Green FRP Tanks/i)).toBeInTheDocument();
    expect(screen.getByText(/BACKWASHING/i)).toBeInTheDocument();

    // Reset
    const resetBtn = screen.getByRole('button', { name: /reset simulation/i });
    fireEvent.click(resetBtn);

    expect(screen.getByText(/Step 1: Deepwell & Pressurized Tank/i)).toBeInTheDocument();
    expect(screen.getByText(/TDS: 002 PPM/i)).toBeInTheDocument();
  });

  test('advances steps automatically over time when playing in service mode', () => {
    render(<RefillSimulatorGame />);

    expect(screen.getByText(/Step 1: Deepwell & Pressurized Tank/i)).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(3450);
    });

    expect(screen.getByText(/Step 2: Raw Water Storage Tank/i)).toBeInTheDocument();
  });
});
