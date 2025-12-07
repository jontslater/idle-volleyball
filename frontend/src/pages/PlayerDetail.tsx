import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { apiClient } from '../api/client';

interface Player {
  id: string;
  name: string;
  level: number;
  experience: number;
  gold: number;
  tokens: number;
  power: number;
  speed: number;
  jump: number;
  technique: number;
  stamina: number;
  wins: number;
  losses: number;
}

export default function PlayerDetail() {
  const { playerId } = useParams();
  const [player, setPlayer] = useState<Player | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (playerId) {
      fetchPlayer();
    }
  }, [playerId]);

  const fetchPlayer = async () => {
    try {
      const response = await apiClient.get(`/players/${playerId}`);
      setPlayer(response.data);
    } catch (error) {
      console.error('Failed to fetch player:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (!player) {
    return <div className="text-center py-12">Player not found</div>;
  }

  const expForNextLevel = player.level * 100;
  const expProgress = (player.experience / expForNextLevel) * 100;

  return (
    <div className="px-4 py-6">
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{player.name}</h1>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div>
            <div className="text-sm text-gray-600">Level</div>
            <div className="text-2xl font-bold">{player.level}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Gold</div>
            <div className="text-2xl font-bold text-yellow-600">{player.gold.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Tokens</div>
            <div className="text-2xl font-bold text-purple-600">{player.tokens}</div>
          </div>
          <div>
            <div className="text-sm text-gray-600">Record</div>
            <div className="text-2xl font-bold">{player.wins}W - {player.losses}L</div>
          </div>
        </div>

        <div className="mb-6">
          <div className="flex justify-between text-sm mb-1">
            <span>Experience</span>
            <span>{player.experience} / {expForNextLevel}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-purple-600 h-2 rounded-full transition-all"
              style={{ width: `${expProgress}%` }}
            ></div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Power</div>
            <div className="text-xl font-bold">{player.power}</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Speed</div>
            <div className="text-xl font-bold">{player.speed}</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Jump</div>
            <div className="text-xl font-bold">{player.jump}</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Technique</div>
            <div className="text-xl font-bold">{player.technique}</div>
          </div>
          <div className="text-center p-4 bg-gray-50 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">Stamina</div>
            <div className="text-xl font-bold">{player.stamina}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          to={`/player/${playerId}/training`}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-center"
        >
          <div className="text-4xl mb-2">💪</div>
          <h3 className="text-lg font-semibold">Training</h3>
          <p className="text-sm text-gray-600">Improve your stats</p>
        </Link>
        <Link
          to={`/player/${playerId}/gear`}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-center"
        >
          <div className="text-4xl mb-2">⚔️</div>
          <h3 className="text-lg font-semibold">Gear</h3>
          <p className="text-sm text-gray-600">Equip and upgrade</p>
        </Link>
        <Link
          to={`/player/${playerId}/quests`}
          className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow text-center"
        >
          <div className="text-4xl mb-2">📋</div>
          <h3 className="text-lg font-semibold">Quests</h3>
          <p className="text-sm text-gray-600">Complete for rewards</p>
        </Link>
      </div>
    </div>
  );
}

