import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
const isDev = import.meta.env.DEV;

export default function Login() {
  const { isAuthenticated, setAuth } = useAuthStore();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/');
    }
  }, [isAuthenticated, navigate]);

  const handleLogin = () => {
    window.location.href = `${API_URL}/api/auth/twitch`;
  };

  const handleDevLogin = async () => {
    setIsLoading(true);
    try {
      const response = await axios.post(`${API_URL}/api/auth/dev/login`, {
        username: 'devuser',
      });
      setAuth(response.data.token, response.data.user);
      navigate('/');
    } catch (error) {
      console.error('Dev login error:', error);
      alert('Dev login failed. Make sure the backend is running.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">🏐 Idle Volleyball</h1>
          <p className="text-gray-300">Train, compete, and dominate the court!</p>
        </div>
        
        <button
          onClick={handleLogin}
          className="w-full bg-[#9146FF] hover:bg-[#7c3aed] text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"/>
          </svg>
          Login with Twitch
        </button>

        {isDev && (
          <>
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-transparent text-gray-400">or</span>
              </div>
            </div>
            
            <button
              onClick={handleDevLogin}
              disabled={isLoading}
              className="w-full bg-gray-600 hover:bg-gray-700 disabled:bg-gray-800 disabled:opacity-50 text-white font-semibold py-3 px-6 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  Logging in...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                  Dev Login (No Twitch Required)
                </>
              )}
            </button>
            <p className="text-gray-500 text-xs text-center mt-2">
              Development mode only
            </p>
          </>
        )}

        <p className="text-gray-400 text-sm text-center mt-6">
          Join streamers and viewers in competitive idle volleyball!
        </p>
      </div>
    </div>
  );
}

