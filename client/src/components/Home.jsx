import React, { useState, useEffect, useRef } from "react";
import { Container, Spinner, Button } from "react-bootstrap";
import { FaArrowDown, FaArrowUp, FaRedoAlt, FaChevronUp, FaChevronDown } from "react-icons/fa";

const API_KEY = import.meta.env.VITE_YT_API_KEY;

const Home = () => {
  const [videoIds, setVideoIds] = useState([]);
  const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const playerRef = useRef(null);
  const touchStartY = useRef(null);
  const touchEndY = useRef(null);

  useEffect(() => {
    fetchVideoIds();
  }, []);

  const fetchVideoIds = async () => {
    setLoading(true);

    try {
      // Check if videoIds already exist in localStorage
      const stored = localStorage.getItem("videoIds");
      if (stored) {
        const storedVideoIds = JSON.parse(stored);
        setVideoIds(storedVideoIds);
        setCurrentVideoIndex(Math.floor(Math.random() * storedVideoIds.length));
        return;
      }

      let allVideoIds = [];
      let nextPageToken = "";
      const maxResults = 500;

      do {
        const response = await fetch(
          `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoDuration=short&maxResults=${maxResults}&q=kids+shorts&key=${API_KEY}&pageToken=${nextPageToken}`
        );

        const data = await response.json();
        console.log("data:", data);
        const ids = data.items
          .filter((item) => item.id.kind === "youtube#video" && item.id.videoId)
          .map((item) => item.id.videoId);

        allVideoIds.push(...ids);
        nextPageToken = data.nextPageToken || "";
      } while (nextPageToken && allVideoIds.length < 500);

      localStorage.setItem("videoIds", JSON.stringify(allVideoIds));
      setVideoIds(allVideoIds);
      setCurrentVideoIndex(Math.floor(Math.random() * allVideoIds.length));
    } catch (error) {
      console.error("Error fetching YouTube Shorts:", error);
    } finally {
      setLoading(false);
    }
  };

  // Load YouTube API script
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
    loadYTScript();
  }, [videoIds]);

  useEffect(() => {
    if (window.YT && videoIds.length) {
      loadPlayer();
    }
  }, [currentVideoIndex, videoIds]);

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
            playerRef.current.seekTo(0);
            playerRef.current.playVideo();
          }
        },
      },
    });
  };

  const handleNextVideo = () => {
    const nextIndex = (currentVideoIndex + 1) % videoIds.length;
    setCurrentVideoIndex(nextIndex);
  };

  const handlePrevVideo = () => {
    const prevIndex =
      (currentVideoIndex - 1 + videoIds.length) % videoIds.length;
    setCurrentVideoIndex(prevIndex);
  };

  const handleRefresh = async () => {
    localStorage.removeItem("videoIds");
    await fetchVideoIds();
  };

  // Touch events for swiping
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
      if (deltaY > 0) {
        handleNextVideo();
      } else {
        handlePrevVideo();
      }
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
      <h2 className="position-absolute top-0 mt-3 w-100 text-center z-3">
        YouTube Shorts Viewer
      </h2>

      {loading || videoIds.length === 0 ? (
        <div className="d-flex justify-content-center align-items-center h-100">
          <Spinner animation="border" variant="light" />
        </div>
      ) : (
        <div
          className="w-100 h-100 d-flex justify-content-center align-items-center position-relative"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div
            id="yt-player"
            style={{
              width: "100%",
              height: "auto",
              maxWidth: "100%",
              maxHeight: "100%",
              aspectRatio: "16/9", // Maintains the 16:9 aspect ratio
              border: "none",
              overflow: "hidden",
            }}
          ></div>

          {/* Floating Buttons */}
          <div
            className="position-absolute bottom-0 mb-4 w-100 d-flex justify-content-center gap-3"
            style={{ zIndex: 10 }}
          >
            <button
              className="btn btn-sm btn-warning d-flex align-items-center gap-1"
              onClick={handleRefresh}
            >
              <FaRedoAlt /> Refresh
            </button>
            <button
              className="btn btn-sm btn-primary d-flex align-items-center gap-1"
              onClick={handlePrevVideo}
            >
              <FaArrowUp /> Prev
            </button>
            <button
              className="btn btn-sm btn-primary d-flex align-items-center gap-1"
              onClick={handleNextVideo}
            >
              <FaArrowDown /> Next
            </button>
          </div>
        </div>
      )}
    </Container>
  );
};

export default Home;
