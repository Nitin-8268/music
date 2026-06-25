// CONFIGURATION - Update these with your exact GitHub details
const GITHUB_USERNAME = "your_github_username";
const REPO_NAME = "your_portfolio_repo_name";
const FOLDER_PATH = "songs"; // Your folder name inside the repo

let trackList = [];
let trackIndex = 0;
let isPlaying = false;
const audio = new Audio();

// DOM Binding
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const trackName = document.getElementById('track-name');
const trackArtist = document.getElementById('track-artist');
const progressBar = document.getElementById('progress-bar');
const currentTimeDisplay = document.getElementById('current-time');
const durationDisplay = document.getElementById('total-duration');
const volumeSlider = document.getElementById('volume-slider');
const playlistContainer = document.getElementById('playlist');
const trackCountDisplay = document.getElementById('track-count');

// Fetch songs DIRECTLY from GitHub Folder API
async function initPlayer() {
    try {
        // GitHub API endpoint to list files in a folder
        const apiUrl = `https://api.github.com/repos/${GITHUB_USERNAME}/${REPO_NAME}/contents/${FOLDER_PATH}`;

        const response = await fetch(apiUrl);
        if (!response.ok) throw new Error("Could not fetch folder contents from GitHub API.");

        const files = await response.json();

        // Filter only .mp3 files and sort them naturally
        const mp3Files = files.filter(file => file.name.lower().endswith('.mp3') || file.name.endsWith('.mp3'));

        // Sort files so Track (2) comes before Track (10)
        mp3Files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

        // Map files directly into our player track list
        trackList = mp3Files.map((file, index) => {
            const fileNameWithNoExt = file.name.replace(/\.[^/.]+$/, ""); // Strip .mp3
            let artistName = "Artist";
            let displayTitle = `Track ${index + 1}`;

            if (fileNameWithNoExt.includes("-")) {
                const parts = fileNameWithNoExt.split("-");
                artistName = parts[0].trim();

                // Pull out the number inside parentheses if available
                const match = parts[1].match(/\((.*?)\)/);
                if (match) {
                    displayTitle = `Track ${match[1]}`;
                }
            }

            return {
                name: displayTitle,
                artist: artistName,
                url: file.download_url // This is the direct raw URL provided by GitHub API
            };
        });

        trackCountDisplay.innerText = trackList.length;

        if (trackList.length > 0) {
            renderPlaylist();
            loadTrack(trackIndex);
        } else {
            trackName.innerText = "No MP3 files found in folder";
        }
    } catch (err) {
        console.error("GitHub API Error:", err);
        trackName.innerText = "Failed to load songs online";
    }
}

function loadTrack(index) {
    trackIndex = index;
    audio.src = trackList[index].url;
    trackName.innerText = trackList[index].name;
    trackArtist.innerText = trackList[index].artist;
    audio.load();
    updatePlaylistUI();
}

function togglePlay() {
    if (trackList.length === 0) return;
    if (!isPlaying) {
        audio.play().then(() => {
            isPlaying = true;
            playBtn.innerHTML = '<i class="fas fa-pause"></i>';
        }).catch(err => console.log("Blocked by browser policy:", err));
    } else {
        audio.pause();
        isPlaying = false;
        playBtn.innerHTML = '<i class="fas fa-play"></i>';
    }
}

function nextTrack() {
    if (trackList.length === 0) return;
    trackIndex = (trackIndex + 1) % trackList.length;
    loadTrack(trackIndex);
    if (isPlaying) audio.play().catch(() => { });
}

function prevTrack() {
    if (trackList.length === 0) return;
    trackIndex = (trackIndex - 1 + trackList.length) % trackList.length;
    loadTrack(trackIndex);
    if (isPlaying) audio.play().catch(() => { });
}

// Progress and Time Logic
audio.addEventListener('timeupdate', () => {
    if (audio.duration) {
        const progress = (audio.currentTime / audio.duration) * 100;
        progressBar.value = progress;

        let curMins = Math.floor(audio.currentTime / 60);
        let curSecs = Math.floor(audio.currentTime % 60);
        let durMins = Math.floor(audio.duration / 60);
        let durSecs = Math.floor(audio.duration % 60);

        if (curSecs < 10) curSecs = "0" + curSecs;
        if (durSecs < 10) durSecs = "0" + durSecs;

        currentTimeDisplay.innerText = `${curMins}:${curSecs}`;
        durationDisplay.innerText = `${durMins}:${durSecs}`;
    }
});

progressBar.addEventListener('input', () => {
    if (audio.duration) {
        audio.currentTime = (progressBar.value / 100) * audio.duration;
    }
});

volumeSlider.addEventListener('input', (e) => {
    audio.volume = e.target.value;
});

function renderPlaylist() {
    playlistContainer.innerHTML = "";
    trackList.forEach((track, index) => {
        const li = document.createElement('li');
        li.innerText = `${track.artist} - ${track.name}`;
        li.addEventListener('click', () => {
            loadTrack(index);
            isPlaying = false;
            togglePlay();
        });
        playlistContainer.appendChild(li);
    });
}

function updatePlaylistUI() {
    const items = playlistContainer.querySelectorAll('li');
    items.forEach((item, index) => {
        if (index === trackIndex) {
            item.classList.add('active');
            item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            item.classList.remove('active');
        }
    });
}

playBtn.addEventListener('click', togglePlay);
nextBtn.addEventListener('click', nextTrack);
prevBtn.addEventListener('click', prevTrack);
audio.addEventListener('ended', nextTrack);

// Boot System
initPlayer();