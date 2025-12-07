import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiClient } from '../api/client';
import { useAuthStore } from '../store/authStore';

interface Player {
  id: string;
  name: string;
  level: number;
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

export default function Dashboard() {
  const { user } = useAuthStore();
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    try {
      const response = await apiClient.get('/players');
      setPlayers(response.data);
    } catch (error) {
      console.error('Failed to fetch players:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">Welcome back, {user?.displayName}!</p>
      </div>

      {players.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <p className="text-gray-600 mb-4">You don't have any players yet.</p>
          <button className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700">
            Create Your First Player
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {players.map((player) => (
            <Link
              key={player.id}
              to={`/player/${player.id}`}
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
            >
              <h2 className="text-xl font-bold text-gray-900 mb-4">{player.name}</h2>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Level</span>
                  <span className="font-semibold">{player.level}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Gold</span>
                  <span className="font-semibold text-yellow-600">{player.gold.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Tokens</span>
                  <span className="font-semibold text-purple-600">{player.tokens}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Record</span>
                  <span className="font-semibold">
                    {player.wins}W - {player.losses}L
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

