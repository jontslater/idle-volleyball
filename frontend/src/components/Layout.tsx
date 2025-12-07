import { ReactNode, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { apiClient } from '../api/client';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const params = useParams();
  const { user, logout, fetchUser } = useAuthStore();
  const [playerId, setPlayerId] = useState<string | null>(null);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  // Get playerId from URL params or fetch first player
  useEffect(() => {
    if (params.playerId) {
      setPlayerId(params.playerId);
    } else {
      // Try to get first player for navigation
      apiClient.get('/players')
        .then(response => {
          if (response.data && response.data.length > 0) {
            setPlayerId(response.data[0].id);
          }
        })
        .catch(() => {
          // Ignore errors
        });
    }
  }, [params.playerId]);

  const baseNavigation = [
    { name: 'Dashboard', href: '/', icon: '🏠' },
    { name: 'Teams', href: '/teams', icon: '👥' },
    { name: 'Matches', href: '/matches', icon: '🏐' },
  ];

  const playerNavigation = playerId ? [
    { name: 'Quests', href: `/player/${playerId}/quests`, icon: '📋' },
    { name: 'Gear', href: `/player/${playerId}/gear`, icon: '⚔️' },
    { name: 'Training', href: `/player/${playerId}/training`, icon: '💪' },
  ] : [];

  const navigation = [...baseNavigation, ...playerNavigation];

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <span className="text-2xl font-bold text-purple-600">🏐 Idle Volleyball</span>
              </div>
              <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={`${
                      location.pathname === item.href
                        ? 'border-purple-500 text-gray-900'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    } inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium`}
                  >
                    <span className="mr-2">{item.icon}</span>
                    {item.name}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex items-center">
              {user && (
                <div className="flex items-center space-x-4">
                  <img
                    src={user.avatarUrl || '/default-avatar.png'}
                    alt={user.displayName}
                    className="h-8 w-8 rounded-full"
                  />
                  <span className="text-sm font-medium text-gray-700">{user.displayName}</span>
                  <button
                    onClick={logout}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}

