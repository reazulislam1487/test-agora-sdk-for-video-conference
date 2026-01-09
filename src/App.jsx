import { useEffect, useRef, useState } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";

const APP_ID = "a16bdead118546d787f442ae617855a6";
const CHANNEL = "test";

export default function App() {
  const clientRef = useRef(null);
  const localTracks = useRef([]);
  const remoteVideoRef = useRef(null);

  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [role, setRole] = useState("audience");

  useEffect(() => {
    clientRef.current = AgoraRTC.createClient({
      mode: "rtc",
      codec: "vp8",
    });

    clientRef.current.on("user-published", async (user, mediaType) => {
      await clientRef.current.subscribe(user, mediaType);

      if (mediaType === "video") {
        user.videoTrack.play(remoteVideoRef.current);
      }
      if (mediaType === "audio") {
        user.audioTrack.play();
      }
    });

    clientRef.current.on("user-unpublished", () => {
      remoteVideoRef.current.innerHTML = "";
    });
  }, []);

  const join = async () => {
    if (joining || joined) return; // 🔒 HARD STOP

    try {
      setJoining(true);

      await clientRef.current.join(APP_ID, CHANNEL, null, null);

      if (role === "host") {
        const tracks = await AgoraRTC.createMicrophoneAndCameraTracks();
        localTracks.current = tracks;
        await clientRef.current.publish(tracks);
        tracks[1].play("local-player");
      }

      setJoined(true);
    } catch (err) {
      console.error("Join failed:", err);
    } finally {
      setJoining(false);
    }
  };

  const leave = async () => {
    localTracks.current.forEach((track) => track.close());
    localTracks.current = [];
    await clientRef.current.leave();
    setJoined(false);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>Agora Virtual Event Test</h2>

      {!joined && (
        <>
          <select onChange={(e) => setRole(e.target.value)}>
            <option value="audience">Attendee</option>
            <option value="host">Organizer (Host)</option>
          </select>

          <br />
          <br />

          <button onClick={join} disabled={joining}>
            {joining ? "Joining..." : "Join Session"}
          </button>
        </>
      )}

      {joined && (
        <>
          <button onClick={leave}>Leave Session</button>

          <div style={{ display: "flex", gap: 20, marginTop: 20 }}>
            <div>
              <h4>Organizer Video</h4>
              <div
                id="local-player"
                style={{ width: 300, height: 200, background: "#000" }}
              />
            </div>

            <div>
              <h4>Attendee View</h4>
              <div
                ref={remoteVideoRef}
                style={{ width: 300, height: 200, background: "#000" }}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
