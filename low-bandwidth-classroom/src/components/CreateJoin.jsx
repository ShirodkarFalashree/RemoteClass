import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const CreateJoin = () => {
  const [code, setCode] = useState("");
  const navigate = useNavigate();

  const createMeeting = () => {
    const newCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    navigate(`/room/${newCode}`);
  };

  const joinMeeting = () => {
    if (code) navigate(`/room/${code}`);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 p-6">
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 shadow-xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-white text-center mb-2">Video Meet</h1>
        <p className="text-white/80 text-center mb-8">Connect with anyone, anywhere</p>
        
        <div className="space-y-4">
          <button 
            onClick={createMeeting} 
            className="w-full bg-white text-blue-600 hover:bg-blue-50 font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
            </svg>
            Create New Meeting
          </button>
          
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/30"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-transparent text-white/80">Or join with a code</span>
            </div>
          </div>
          
          <div className="flex space-x-2">
            <input
              className="flex-1 px-4 py-3 rounded-xl bg-white/20 text-white placeholder-white/70 border border-white/30 focus:outline-none focus:ring-2 focus:ring-white/50"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Enter code"
            />
            <button 
              onClick={joinMeeting} 
              className="bg-green-500 hover:bg-green-600 text-white font-semibold py-3 px-4 rounded-xl transition-all flex items-center justify-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-8.707l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L9 9.414V13a1 1 0 102 0V9.414l1.293 1.293a1 1 0 001.414-1.414z" clipRule="evenodd" />
              </svg>
              Join
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateJoin;