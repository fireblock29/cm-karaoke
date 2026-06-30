document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    // DOM Elements
    const songsListEl = document.getElementById('songs');
    const currentSongEl = document.getElementById('current-song');
    const playPauseBtn = document.getElementById('play-pause-btn');
    const playPauseIcon = playPauseBtn.querySelector('img');
    const stopBtn = document.getElementById('stop-btn');
    const videoPreview = document.getElementById('video-preview');
    const previewPlaceholder = document.getElementById('preview-placeholder');
    const progressBarContainer = document.getElementById('progress-bar-container');
    const progressBar = document.getElementById('progress-bar');

    // State
    let currentSong = null;
    let isPlaying = false;

    // --- Functions ---
    const updatePlayPauseIcon = () => {
        playPauseIcon.src = isPlaying ? '/images/pause.png' : '/images/play.png';
    };

    const setActiveSong = (songFile) => {
        document.querySelectorAll('#songs li').forEach(li => {
            li.classList.remove('active');
            if (li.dataset.song === songFile) {
                li.classList.add('active');
            }
        });
    };

    // --- Load Songs ---
    fetch('/api/songs')
        .then(response => response.json())
        .then(songs => {
            songsListEl.innerHTML = '';
            songs.forEach(song => {
                const li = document.createElement('li');
                li.textContent = song.replace(/\.[^/.]+$/, "");
                li.dataset.song = song;
                li.addEventListener('click', () => {
                    socket.emit('control', { action: 'play', song: song });
                });
                songsListEl.appendChild(li);
            });
        });

    // --- Playback Controls ---
    playPauseBtn.addEventListener('click', () => {
        if (!currentSong) return;
        const action = isPlaying ? 'pause' : 'play';
        const eventData = { action: action, song: currentSong };
        if (action === 'play') {
            eventData.time = videoPreview.currentTime;
        }
        socket.emit('control', eventData);
    });

    stopBtn.addEventListener('click', () => {
        if (!currentSong) return;
        socket.emit('control', { action: 'stop' });
    });

    progressBarContainer.addEventListener('click', (e) => {
        if (!currentSong) return;
        const rect = progressBarContainer.getBoundingClientRect();
        const offsetX = e.clientX - rect.left;
        const percentage = offsetX / rect.width;
        socket.emit('control', { action: 'seek', time: percentage });
    });

    // --- Socket.IO Events ---
    socket.on('control', (data) => {
        switch (data.action) {
            case 'play':
                isPlaying = true;
                if (currentSong !== data.song) {
                    currentSong = data.song;
                    currentSongEl.textContent = currentSong.replace(/\.[^/.]+$/, "");
                    videoPreview.src = `/songs/${currentSong}`;
                    setActiveSong(currentSong);
                }
                videoPreview.style.display = 'block';
                previewPlaceholder.style.display = 'none';
                videoPreview.play();
                break;
            case 'pause':
                isPlaying = false;
                videoPreview.pause();
                break;
            case 'stop':
                isPlaying = false;
                currentSong = null;
                currentSongEl.textContent = 'Aucune';
                videoPreview.pause();
                videoPreview.currentTime = 0;
                videoPreview.style.display = 'none';
                previewPlaceholder.style.display = 'block';
                if(progressBar) progressBar.value = 0;
                setActiveSong(null);
                break;
            case 'seek':
                if (videoPreview.duration) {
                    videoPreview.currentTime = videoPreview.duration * data.time;
                }
                break;
        }
        updatePlayPauseIcon();
    });

    // Update progress bar from display feedback
    socket.on('timeupdate', (data) => {
        if (progressBar) {
            progressBar.value = data.percentage;
        }
    });

    // Sync preview video time with display
    videoPreview.addEventListener('timeupdate', () => {
        if (videoPreview.duration) {
            const percentage = (videoPreview.currentTime / videoPreview.duration) * 100;
            if(progressBar) progressBar.value = percentage;
        }
    });
});
