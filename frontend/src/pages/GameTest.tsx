/**
 * Game Test Page - Standalone test page for the volleyball game engine
 */

import { useEffect, useRef, useState } from 'react';
import { MatchSimulator } from '../game';

export default function GameTest() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const simulatorRef = useRef<MatchSimulator | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [matchState, setMatchState] = useState<any>(null);
  const [playerScore, setPlayerScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Initialize simulator with test stats
    const simulator = new MatchSimulator({
      canvas: canvasRef.current,
      playerStats: {
        power: 15,
        speed: 12,
        jump: 14,
        technique: 13,
        stamina: 11,
      },
      opponentStats: {
        power: 13,
        speed: 14,
        jump: 12,
        technique: 15,
        stamina: 13,
      },
      onMatchComplete: (result) => {
        console.log('Match complete!', result);
        setIsRunning(false);
        alert(`Match Complete! Winner: ${result.winner}`);
      },
    });

    simulatorRef.current = simulator;

    // Listen for score updates
    const engine = simulator.getEngine();
    engine.on('score:update', (scores: any) => {
      setPlayerScore(scores.playerScore);
      setOpponentScore(scores.opponentScore);
      setMatchState(simulator.getMatchState());
    });

    return () => {
      simulator.destroy();
    };
  }, []);

  const handleStart = () => {
    if (simulatorRef.current) {
      simulatorRef.current.startMatch();
      setIsRunning(true);
    }
  };

  const handlePause = () => {
    if (simulatorRef.current) {
      simulatorRef.current.pause();
      setIsRunning(false);
    }
  };

  const handleResume = () => {
    if (simulatorRef.current) {
      simulatorRef.current.resume();
      setIsRunning(true);
    }
  };

  const handleStop = () => {
    if (simulatorRef.current) {
      simulatorRef.current.stop();
      setIsRunning(false);
      setPlayerScore(0);
      setOpponentScore(0);
      setMatchState(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-4xl font-bold mb-8">🏐 Volleyball Game Test</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Game Canvas */}
          <div className="lg:col-span-2">
            <div className="bg-gray-800 rounded-lg p-4 mb-4">
              <div className="bg-gray-700 rounded overflow-hidden" style={{ aspectRatio: '2/1' }}>
                <canvas
                  ref={canvasRef}
                  className="w-full h-full"
                  style={{ display: 'block' }}
                />
              </div>
            </div>

            {/* Controls */}
            <div className="flex gap-4">
              {!isRunning ? (
                <button
                  onClick={handleStart}
                  className="px-6 py-3 bg-green-600 hover:bg-green-700 rounded-lg font-semibold"
                >
                  Start Match
                </button>
              ) : (
                <>
                  <button
                    onClick={handlePause}
                    className="px-6 py-3 bg-yellow-600 hover:bg-yellow-700 rounded-lg font-semibold"
                  >
                    Pause
                  </button>
                  <button
                    onClick={handleResume}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold"
                  >
                    Resume
                  </button>
                </>
              )}
              <button
                onClick={handleStop}
                className="px-6 py-3 bg-red-600 hover:bg-red-700 rounded-lg font-semibold"
              >
                Stop
              </button>
            </div>
          </div>

          {/* Score & Info Panel */}
          <div className="lg:col-span-1">
            <div className="bg-gray-800 rounded-lg p-6">
              <h2 className="text-2xl font-bold mb-4">Match Info</h2>

              <div className="space-y-4">
                <div>
                  <div className="text-sm text-gray-400 mb-2">Score</div>
                  <div className="text-3xl font-bold">
                    <span className="text-blue-400">{playerScore}</span>
                    {' - '}
                    <span className="text-red-400">{opponentScore}</span>
                  </div>
                </div>

                {matchState && (
                  <>
                    <div>
                      <div className="text-sm text-gray-400 mb-1">Current Set</div>
                      <div className="text-xl">
                        Set {matchState.currentSet} of {matchState.maxSets}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-400 mb-1">Rallies</div>
                      <div className="text-xl">{matchState.rallyHistory.length}</div>
                    </div>

                    <div>
                      <div className="text-sm text-gray-400 mb-1">Status</div>
                      <div className="text-xl">
                        {matchState.isComplete ? (
                          <span className="text-yellow-400">Complete</span>
                        ) : (
                          <span className="text-green-400">In Progress</span>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-gray-800 rounded-lg p-6 mt-6">
              <h3 className="text-lg font-semibold mb-2">Instructions</h3>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>• Click "Start Match" to begin</li>
                <li>• Matches are best of 3 sets</li>
                <li>• First to 25 points wins a set</li>
                <li>• Must win by 2 points</li>
                <li>• Stats determine rally outcomes</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

