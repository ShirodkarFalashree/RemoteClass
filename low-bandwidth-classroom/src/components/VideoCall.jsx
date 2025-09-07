import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";

const VideoCall = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const localVideo = useRef();
  const remoteVideo = useRef();
  const pc = useRef(null);
  const socketRef = useRef(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("Connecting...");
  const [participantCount, setParticipantCount] = useState(1);

  useEffect(() => {
    const initializeCall = async () => {
      try {
        // Get user media first
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 640, height: 480 },
          audio: true
        });
        
        localVideo.current.srcObject = stream;
        
        // Initialize socket connection
        socketRef.current = io("https://remoteclass.onrender.com");
        
        // Initialize peer connection
        pc.current = new RTCPeerConnection({
          iceServers: [
            { urls: "stun:stun.l.google.com:19302" },
            { urls: "stun:stun1.l.google.com:19302" },
            { urls: "stun:stun2.l.google.com:19302" }
          ]
        });

        // Add local stream tracks to peer connection
        stream.getTracks().forEach(track => {
          pc.current.addTrack(track, stream);
        });

        // Handle remote stream
        pc.current.ontrack = (event) => {
          if (remoteVideo.current) {
            remoteVideo.current.srcObject = event.streams[0];
            setConnectionStatus("Connected");
          }
        };

        // Handle ICE candidates
        pc.current.onicecandidate = (event) => {
          if (event.candidate) {
            socketRef.current.emit("signal", { roomId, data: event.candidate });
          }
        };

        // Handle connection state changes
        pc.current.onconnectionstatechange = () => {
          setConnectionStatus(pc.current.connectionState);
        };

        // Join the room
        socketRef.current.emit("join-room", roomId);

        // Socket event handlers
        socketRef.current.on("user-joined", async (userId) => {
          console.log("User joined:", userId);
          setConnectionStatus("User joined, establishing connection...");
          
          // Only create offer if we're the new user
          if (userId !== socketRef.current.id) {
            try {
              const offer = await pc.current.createOffer();
              await pc.current.setLocalDescription(offer);
              socketRef.current.emit("signal", { roomId, target: userId, data: offer });
            } catch (error) {
              console.error("Error creating offer:", error);
            }
          }
        });

        socketRef.current.on("signal", async ({ data, from }) => {
          try {
            if (data.type === "offer") {
              await pc.current.setRemoteDescription(new RTCSessionDescription(data));
              const answer = await pc.current.createAnswer();
              await pc.current.setLocalDescription(answer);
              socketRef.current.emit("signal", { roomId, target: from, data: answer });
            } else if (data.type === "answer") {
              await pc.current.setRemoteDescription(new RTCSessionDescription(data));
            } else if (data.candidate) {
              await pc.current.addIceCandidate(new RTCIceCandidate(data));
            }
          } catch (error) {
            console.error("Error handling signal:", error);
          }
        });

        socketRef.current.on("user-left", (userId) => {
          console.log("User left:", userId);
          setConnectionStatus("User left the meeting");
          if (remoteVideo.current.srcObject) {
            remoteVideo.current.srcObject = null;
          }
        });

        socketRef.current.on("participants-updated", (count) => {
          setParticipantCount(count);
        });

      } catch (error) {
        console.error("Error accessing media devices:", error);
        alert("Could not access camera/microphone. Please check permissions.");
      }
    };

    initializeCall();

    return () => {
      if (pc.current) {
        pc.current.close();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
      
      // Stop all media tracks
      if (localVideo.current && localVideo.current.srcObject) {
        localVideo.current.srcObject.getTracks().forEach(track => track.stop());
      }
    };
  }, [roomId]);

  const toggleMute = () => {
    if (localVideo.current.srcObject) {
      const audioTracks = localVideo.current.srcObject.getAudioTracks();
      if (audioTracks.length > 0) {
        audioTracks[0].enabled = muted;
        setMuted(!muted);
      }
    }
  };

  const toggleCamera = () => {
    if (localVideo.current.srcObject) {
      const videoTracks = localVideo.current.srcObject.getVideoTracks();
      if (videoTracks.length > 0) {
        videoTracks[0].enabled = cameraOff;
        setCameraOff(!cameraOff);
      }
    }
  };

  const copyLink = () => {
    const meetingLink = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(meetingLink)
      .then(() => {
        alert("Meeting link copied to clipboard!");
      })
      .catch(err => {
        console.error("Could not copy text: ", err);
      });
  };

  const leaveCall = () => {
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 p-6">
      <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6 shadow-xl">
        <div className="flex justify-between items-center mb-6">
          <div className="text-white">
            <h2 className="text-xl font-semibold">Meeting: <span className="font-mono">{roomId}</span></h2>
            <p className="text-sm text-white/80">{connectionStatus}</p>
          </div>
          <div className="flex items-center space-x-2">
            <div className="bg-white/20 text-white px-3 py-1 rounded-full text-sm">
              {participantCount} participant{participantCount !== 1 ? 's' : ''}
            </div>
            <button 
              onClick={copyLink} 
              className="bg-white/20 hover:bg-white/30 text-white font-semibold py-2 px-3 rounded-xl transition-all flex items-center gap-1 text-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
              </svg>
              Copy Link
            </button>
          </div>
        </div>
        
        <div className="relative bg-black rounded-xl overflow-hidden aspect-video mb-6">
          <video ref={remoteVideo} autoPlay playsInline className="w-full h-full object-cover" />
          <video 
            ref={localVideo} 
            autoPlay 
            playsInline 
            muted 
            className="absolute bottom-4 right-4 w-40 h-32 object-cover rounded-lg border-2 border-white shadow-lg" 
          />
        </div>
        
        <div className="flex justify-center space-x-4">
          <button 
            onClick={toggleMute} 
            className="bg-white/20 hover:bg-white/30 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center gap-2"
          >
            {muted ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM12.293 7.293a1 1 0 011.414 0L15 8.586l1.293-1.293a1 1 0 111.414 1.414L16.414 10l1.293 1.293a1 1 0 01-1.414 1.414L15 11.414l-1.293 1.293a1 1 0 01-1.414-1.414L13.586 10l-1.293-1.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
                Unmute
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
                </svg>
                Mute
              </>
            )}
          </button>
          
          <button 
            onClick={toggleCamera} 
            className="bg-white/20 hover:bg-white/30 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center gap-2"
          >
            {cameraOff ? (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z" />
                </svg>
                Camera On
              </>
            ) : (
              <>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
                Camera Off
              </>
            )}
          </button>
          
          <button 
            onClick={leaveCall} 
            className="bg-red-500 hover:bg-red-600 text-white font-semibold py-3 px-6 rounded-xl transition-all flex items-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 3a1 1 0 00-1 1v12a1 1 0 102 0V4a1 1 0 00-1-1zm10.293 9.293a1 1 0 001.414 1.414l3-3a1 1 0 000-1.414l-3-3a1 1 0 10-1.414 1.414L14.586 9H7a1 1 0 100 2h7.586l-1.293 1.293z" clipRule="evenodd" />
            </svg>
            Leave
          </button>
        </div>
      </div>
    </div>
  );
};

export default VideoCall;