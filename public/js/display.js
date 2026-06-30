document.addEventListener('DOMContentLoaded', () => {
    const socket = io();

    const videoPlayer = document.getElementById('video-player');
    const videoContainer = document.getElementById('video-container');
    const placeholder = document.getElementById('placeholder');
    const placeholderImg1 = document.getElementById('placeholder-img-1');
    const placeholderImg2 = document.getElementById('placeholder-img-2');
    const fullscreenBtn = document.getElementById('fullscreen-btn');

    let slideshowInterval = null;

    const startSlideshow = () => {
        if (slideshowInterval) return; // Already running
        slideshowInterval = setInterval(() => {
            placeholderImg1.classList.toggle('visible');
            placeholderImg2.classList.toggle('visible');
        }, 15000); // 15 seconds
    };

    const stopSlideshow = () => {
        clearInterval(slideshowInterval);
        slideshowInterval = null;
    };

    // Initial state
    videoPlayer.style.display = 'none';
    placeholder.style.display = 'flex';
    startSlideshow();

    socket.on('control', (data) => {
        console.log('Commande reçue:', data);
        const { action, song } = data;

        switch (action) {
            case 'play':
                // If the source is not set or is wrong, load the new song.
                if (!videoPlayer.src || !videoPlayer.src.includes(song)) {
                    placeholder.style.display = 'none';
                    videoPlayer.style.display = 'block';
                    videoPlayer.src = `/songs/${song}`;
                }
                // If a specific time is provided, seek to it before playing.
                if (data.time) {
                    videoPlayer.currentTime = data.time;
                }
                videoPlayer.play();
                stopSlideshow();
                break;
            case 'pause':
                videoPlayer.pause();
                break;
            case 'stop':
                videoPlayer.pause();
                videoPlayer.currentTime = 0;
                videoPlayer.style.display = 'none';
                placeholder.style.display = 'flex';
                startSlideshow();
                break;
            case 'seek':
                if (videoPlayer.duration) {
                    videoPlayer.currentTime = videoPlayer.duration * data.time;
                }
                break;
        }
    });

    // Gérer le plein écran
    fullscreenBtn.addEventListener('click', () => {
        if (videoContainer.requestFullscreen) {
            videoContainer.requestFullscreen();
        } else if (videoContainer.mozRequestFullScreen) { /* Firefox */
            videoContainer.mozRequestFullScreen();
        } else if (videoContainer.webkitRequestFullscreen) { /* Chrome, Safari & Opera */
            videoContainer.webkitRequestFullscreen();
        } else if (videoContainer.msRequestFullscreen) { /* IE/Edge */
            videoContainer.msRequestFullscreen();
        }
    });

    // Quand la vidéo est terminée, revenir à l'état initial
    videoPlayer.addEventListener('ended', () => {
        videoPlayer.style.display = 'none';
        placeholder.style.display = 'flex';
        socket.emit('control', { action: 'stop' }); // Informer l'admin que c'est fini
        startSlideshow();
    });

    // Envoyer la progression à l'admin
    videoPlayer.addEventListener('timeupdate', () => {
        if (videoPlayer.duration) {
            const percentage = (videoPlayer.currentTime / videoPlayer.duration) * 100;
            socket.emit('timeupdate', { percentage: percentage });
        }
    });
});
