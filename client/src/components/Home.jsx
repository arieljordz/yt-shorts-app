import React, { useState, useEffect, useRef } from "react";
import { Container, Spinner, Button } from "react-bootstrap";
import { FaArrowDown, FaArrowUp } from "react-icons/fa";

const API_KEY = import.meta.env.VITE_YT_API_KEY;
const LOCAL_STORAGE_KEY = "yt_video_ids";

const Home = () => {
  const [videoIds, setVideoIds] = useState([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const playerRef = useRef(null);
  const touchStartY = useRef(null);
  const touchEndY = useRef(null);

  useEffect(() => {
    const storedIds = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (storedIds) {
      const parsedIds = JSON.parse(storedIds);
      setVideoIds(parsedIds);
      setCurrentVideoIndex(Math.floor(Math.random() * parsedIds.length));
      setLoading(false);
    } else {
      fetchVideoIds();
    }
  }, []);

  const fetchVideoIds = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&maxResults=25&q=kids+shorts&key=${API_KEY}`
      );
      const data = await response.json();
      const ids = data.items.map((item) => item.id.videoId).filter(Boolean);
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(ids));
      setVideoIds(ids);
      setCurrentVideoIndex(Math.floor(Math.random() * ids.length));
    } catch (error) {
      console.error("Error fetching YouTube Shorts:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const loadYTScript = () => {
      if (!window.YT) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName("script")[0];
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
        window.onYouTubeIframeAPIReady = loadPlayer;
      } else {
        loadPlayer();
      }
    };
    if (videoIds.length > 0) loadYTScript();
  }, [videoIds]);

  useEffect(() => {
    if (window.YT && videoIds.length) {
      loadPlayer();
    }
  }, [currentVideoIndex]);

  const loadPlayer = () => {
    if (playerRef.current) {
      playerRef.current.destroy();
    }

    playerRef.current = new window.YT.Player("yt-player", {
      videoId: videoIds[currentVideoIndex],
      playerVars: {
        autoplay: 1,
        controls: 0,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
      },
      events: {
        onReady: (event) => {
          event.target.playVideo();
        },
        onStateChange: (event) => {
          if (event.data === window.YT.PlayerState.ENDED) {
            event.target.seekTo(0);
            event.target.playVideo();
          }
        },
      },
    });
  };

  const getRandomIndex = () => {
    if (videoIds.length < 2) return 0;
    let newIndex;
    do {
      newIndex = Math.floor(Math.random() * videoIds.length);
    } while (newIndex === currentVideoIndex);
    return newIndex;
  };

  const handleNextVideo = () => {
    setCurrentVideoIndex(getRandomIndex());
  };

  const handlePrevVideo = () => {
    setCurrentVideoIndex(getRandomIndex());
  };

  const handleTouchStart = (e) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    touchEndY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = () => {
    if (!touchStartY.current || !touchEndY.current) return;
    const deltaY = touchStartY.current - touchEndY.current;

    if (Math.abs(deltaY) > 50) {
      deltaY > 0 ? handleNextVideo() : handlePrevVideo();
    }

    touchStartY.current = null;
    touchEndY.current = null;
  };

  return (
    <Container
      fluid
      className="bg-dark text-white p-0"
      style={{ height: "100vh", overflow: "hidden", position: "relative" }}
    >
      <h2 className="position-absolute top-0 mt-2 w-100 text-center z-3">
        YouTube Shorts Viewer
      </h2>

      {loading ? (
        <div className="d-flex justify-content-center align-items-center h-100">
          <Spinner animation="border" variant="light" />
        </div>
      ) : (
        <div
          className="w-100 h-100 d-flex justify-content-center align-items-center"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div
            id="yt-player"
            style={{
              width: "100vw",
              height: "100vh",
              border: "none",
              overflow: "hidden",
            }}
          ></div>

          {/* Buttons */}
          <div className="position-absolute bottom-0 mb-3 w-100 d-flex justify-content-center gap-4 z-3">
            <Button variant="light" onClick={handlePrevVideo}>
              <FaArrowUp /> Prev
            </Button>
            <Button variant="light" onClick={handleNextVideo}>
              <FaArrowDown /> Next
            </Button>
          </div>
        </div>
      )}
    </Container>
  );
};

export default Home;
