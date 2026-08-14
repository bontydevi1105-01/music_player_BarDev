/*
|--------------------------------------------------------------------------
| Global state
|--------------------------------------------------------------------------
*/
let contentHidden = false;

const mainContent =
    document.querySelector(".main");

const contentToggleButton =
    document.getElementById(
        "contentToggleButton"
    );


let player = null;

let playerReady = false;

let youtubeAPIReady = false;

let playlist = [];

let currentIndex = -1;

let progressTimer = null;

let isSeeking = false;


/*
|--------------------------------------------------------------------------
| YouTube API callback
|--------------------------------------------------------------------------
|
| YouTube calls this function after the IFrame API loads.
|
*/

window.onYouTubeIframeAPIReady = function () {

    console.log(
        "YouTube IFrame API loaded"
    );

    youtubeAPIReady = true;

};


/*
|--------------------------------------------------------------------------
| Create YouTube Player
|--------------------------------------------------------------------------
*/

function createPlayer(videoId) {

    if (!youtubeAPIReady) {

        console.log(
            "YouTube API is not ready"
        );

        return;

    }


    if (player) {

        return;

    }


    console.log(
        "Creating YouTube player:",
        videoId
    );


    player = new YT.Player("youtube-player", {

        videoId: videoId,

        playerVars: {
            autoplay: 1,
            controls: 0,
            rel: 0,
            modestbranding: 1,
            playsinline: 1
        },

        events: {
            onReady: handlePlayerReady,
            onStateChange: handlePlayerStateChange,
            onError: handlePlayerError
        }

    });

}


/*
|--------------------------------------------------------------------------
| Player ready
|--------------------------------------------------------------------------
*/

function handlePlayerReady(event) {

    console.log(
        "YouTube player ready"
    );


    playerReady = true;


    /*
     * Default volume.
     */

    player.setVolume(
        Number(
            document.getElementById(
                "volumeControl"
            ).value
        )
    );


    /*
     * Start playback.
     */

    event.target.playVideo();

}


/*
|--------------------------------------------------------------------------
| Player state
|--------------------------------------------------------------------------
*/

/*
|--------------------------------------------------------------------------
| Player state
|--------------------------------------------------------------------------
*/

function handlePlayerStateChange(event) {

    console.log(
        "YouTube state:",
        event.data
    );

    const musicPlayer =
        document.querySelector(".music-player");


    /*
     * PLAYING
     */

    if (
        event.data ===
        YT.PlayerState.PLAYING
    ) {

        /*
         * SHOW YOUTUBE VIDEO
         */

        document.body.classList.add(
            "song-playing"
        );


        /*
         * Update play button
         */

        document.getElementById(
            "playButton"
        ).textContent = "⏸";


        /*
         * Add playing effect
         */

        if (musicPlayer) {

            musicPlayer.classList.add(
                "playing"
            );

        }


        /*
         * Automatically hide the
         * search results + playlist.
         */

        hideContent();


        /*
         * Start updating seek bar.
         */

        startProgressTimer();

    }


    /*
     * PAUSED
     */

    else if (
        event.data ===
        YT.PlayerState.PAUSED
    ) {

        /*
         * KEEP VIDEO VISIBLE
         *
         * Do NOT remove song-playing here.
         * The video should remain visible
         * while paused.
         */

        document.getElementById(
            "playButton"
        ).textContent = "▶";


        if (musicPlayer) {

            musicPlayer.classList.remove(
                "playing"
            );

        }


        stopProgressTimer();

    }


    /*
     * ENDED
     */

    else if (
        event.data ===
        YT.PlayerState.ENDED
    ) {

        stopProgressTimer();

        resetProgress();


        /*
         * Go to next song.
         */

        playNext();

    }


    /*
     * CUED
     */

    else if (
        event.data ===
        YT.PlayerState.CUED
    ) {

        document.getElementById(
            "playButton"
        ).textContent = "▶";

    }

}

/*
|--------------------------------------------------------------------------
| YouTube errors
|--------------------------------------------------------------------------
*/

function handlePlayerError(event) {

    console.error(
        "YouTube Player Error:",
        event.data
    );


    const messages = {

        2:
            "Invalid YouTube video ID.",

        5:
            "The YouTube player could not load.",

        100:
            "This video was removed or is unavailable.",

        101:
            "This video does not allow embedding.",

        150:
            "This video does not allow embedding."

    };


    const message =
        messages[event.data] ||
        "Unable to play this video.";


    document.getElementById(
        "currentTitle"
    ).textContent = message;


    /*
     * Automatically try the next song
     * for embedding errors.
     */

    if (
        event.data === 101 ||
        event.data === 150 ||
        event.data === 100
    ) {

        setTimeout(
            () => {

                playNext();

            },
            1500
        );

    }

}


/*
|--------------------------------------------------------------------------
| Play song
|--------------------------------------------------------------------------
*/

function playSong(index) {

    if (
        index < 0 ||
        index >= playlist.length
    ) {

        return;

    }


    const song =
        playlist[index];


    currentIndex = index;


    console.log(
        "Playing:",
        song.title
    );


    console.log(
        "Video ID:",
        song.videoId
    );


    /*
     * Update title.
     */

    document.getElementById(
        "currentTitle"
    ).textContent =
        song.title;


    /*
     * Update channel.
     */

    document.getElementById(
        "currentChannel"
    ).textContent =
        song.channel;


    /*
     * Update thumbnail.
     */

    document.getElementById(
        "playerThumbnail"
    ).src =
        song.thumbnail;


    /*
     * Reset seek bar.
     */

    resetProgress();


    /*
     * Update playlist.
     */

    renderPlaylist();


    /*
     * YouTube API hasn't loaded.
     */

    if (!youtubeAPIReady) {

        console.log(
            "Waiting for YouTube API..."
        );

        return;

    }


    /*
     * Create player first time.
     */

    if (!player) {

        createPlayer(
            song.videoId
        );

        return;

    }


    /*
     * Existing player.
     */

    if (playerReady) {

        player.loadVideoById(
            song.videoId
        );

    }

}


/*
|--------------------------------------------------------------------------
| Add song
|--------------------------------------------------------------------------
*/

function addToPlaylist(song) {

    const exists =
        playlist.some(
            item =>
                item.videoId ===
                song.videoId
        );


    if (exists) {

        return;

    }


    playlist.push(song);


    updatePlaylistCount();

    renderPlaylist();

}


/*
|--------------------------------------------------------------------------
| Render playlist
|--------------------------------------------------------------------------
*/

function renderPlaylist() {

    const playlistElement =
        document.getElementById(
            "playlist"
        );


    playlistElement.innerHTML = "";


    /*
     * Empty playlist
     */

    if (playlist.length === 0) {

        playlistElement.innerHTML = `

            <div class="empty-playlist">

                Your playlist is empty

            </div>

        `;

        return;

    }


    /*
     * Songs
     */

    playlist.forEach(
        (song, index) => {


            const item =
                document.createElement(
                    "div"
                );


            item.className =
                "playlist-item";


            /*
             * Highlight current song.
             */

            if (
                index === currentIndex
            ) {

                item.classList.add(
                    "active"
                );

            }


            item.innerHTML = `

                <img
                    src="${escapeHtml(
                        song.thumbnail
                    )}"
                    alt=""
                >


                <div
                    class="playlist-item-info"
                >

                    <div
                        class="playlist-item-title"
                    >
                        ${escapeHtml(
                            song.title
                        )}
                    </div>


                    <div
                        class="playlist-item-channel"
                    >
                        ${escapeHtml(
                            song.channel
                        )}
                    </div>

                </div>

            `;


            item.addEventListener(
                "click",
                () => {

                    playSong(index);

                }
            );


            playlistElement.appendChild(
                item
            );

        }
    );

}


/*
|--------------------------------------------------------------------------
| Playlist count
|--------------------------------------------------------------------------
*/
/*
|--------------------------------------------------------------------------
| Playlist count
|--------------------------------------------------------------------------
*/

function updatePlaylistCount() {

    document.getElementById(
        "playlistCount"
    ).textContent =
        `${playlist.length} songs`;

}


/*
|--------------------------------------------------------------------------
| Next
|--------------------------------------------------------------------------
*/

function playNext() {

    if (
        playlist.length === 0
    ) {

        return;

    }


    let nextIndex =
        currentIndex + 1;


    if (
        nextIndex >= playlist.length
    ) {

        nextIndex = 0;

    }


    playSong(
        nextIndex
    );

}


/*
|--------------------------------------------------------------------------
| Previous
|--------------------------------------------------------------------------
*/

function playPrevious() {

    if (
        playlist.length === 0
    ) {

        return;

    }


    /*
     * If song has played more than
     * 3 seconds, restart it.
     */

    if (
        player &&
        playerReady &&
        player.getCurrentTime() > 3
    ) {

        player.seekTo(
            0,
            true
        );

        return;

    }


    let previousIndex =
        currentIndex - 1;


    if (
        previousIndex < 0
    ) {

        previousIndex =
            playlist.length - 1;

    }


    playSong(
        previousIndex
    );

}


/*
|--------------------------------------------------------------------------
| Play / Pause
|--------------------------------------------------------------------------
*/

function togglePlayPause() {

    /*
     * No player yet.
     */

    if (
        !player ||
        !playerReady
    ) {

        if (
            currentIndex >= 0
        ) {

            playSong(
                currentIndex
            );

        }

        return;

    }


    const state =
        player.getPlayerState();


    if (
        state ===
        YT.PlayerState.PLAYING
    ) {

        player.pauseVideo();

    }

    else {

        player.playVideo();

    }

}


/*
|--------------------------------------------------------------------------
| Progress timer
|--------------------------------------------------------------------------
*/

function startProgressTimer() {

    stopProgressTimer();


    progressTimer =
        setInterval(
            updateProgress,
            250
        );

}


/*
|--------------------------------------------------------------------------
| Stop progress timer
|--------------------------------------------------------------------------
*/

function stopProgressTimer() {

    if (
        progressTimer !== null
    ) {

        clearInterval(
            progressTimer
        );

        progressTimer = null;

    }

}


/*
|--------------------------------------------------------------------------
| Update progress
|--------------------------------------------------------------------------
*/

function updateProgress() {

    if (
        !player ||
        !playerReady ||
        isSeeking
    ) {

        return;

    }


    const current =
        player.getCurrentTime();


    const duration =
        player.getDuration();


    if (
        !duration ||
        duration <= 0
    ) {

        return;

    }


    /*
     * Percentage.
     */

    const percentage =
        (
            current /
            duration
        ) * 100;


    /*
     * Update slider.
     */

    document.getElementById(
        "seekBar"
    ).value =
        percentage;


    /*
     * Update current time.
     */

    document.getElementById(
        "currentTime"
    ).textContent =
        formatTime(
            current
        );


    /*
     * Update duration.
     */

    document.getElementById(
        "duration"
    ).textContent =
        formatTime(
            duration
        );

}


/*
|--------------------------------------------------------------------------
| Reset progress
|--------------------------------------------------------------------------
*/

function resetProgress() {

    const seekBar =
        document.getElementById(
            "seekBar"
        );


    seekBar.value = 0;


    document.getElementById(
        "currentTime"
    ).textContent =
        "0:00";


    document.getElementById(
        "duration"
    ).textContent =
        "0:00";

}


/*
|--------------------------------------------------------------------------
| Format time
|--------------------------------------------------------------------------
*/

function formatTime(seconds) {

    if (
        !seconds ||
        Number.isNaN(seconds)
    ) {

        return "0:00";

    }


    seconds =
        Math.floor(seconds);


    const minutes =
        Math.floor(
            seconds / 60
        );


    const remainingSeconds =
        seconds % 60;


    return (
        minutes +
        ":" +
        String(
            remainingSeconds
        ).padStart(
            2,
            "0"
        )
    );

}


/*
|--------------------------------------------------------------------------
| Seek bar
|--------------------------------------------------------------------------
*/

const seekBar =
    document.getElementById(
        "seekBar"
    );


/*
 * User starts dragging.
 */

seekBar.addEventListener(
    "mousedown",
    () => {

        isSeeking = true;

    }
);


seekBar.addEventListener(
    "touchstart",
    () => {

        isSeeking = true;

    }
);


/*
 * While dragging.
 */

seekBar.addEventListener(
    "input",
    event => {

        if (
            !player ||
            !playerReady
        ) {

            return;

        }


        const duration =
            player.getDuration();


        if (
            !duration ||
            duration <= 0
        ) {

            return;

        }


        const percentage =
            Number(
                event.target.value
            );


        const newTime =
            (
                percentage /
                100
            ) * duration;


        document.getElementById(
            "currentTime"
        ).textContent =
            formatTime(
                newTime
            );

    }
);


/*
 * User releases slider.
 */

function finishSeeking() {

    if (
        !player ||
        !playerReady
    ) {

        isSeeking = false;

        return;

    }


    const duration =
        player.getDuration();


    if (
        !duration ||
        duration <= 0
    ) {

        isSeeking = false;

        return;

    }


    const percentage =
        Number(
            seekBar.value
        );


    const newTime =
        (
            percentage /
            100
        ) * duration;


    console.log(
        "Seeking to:",
        newTime
    );


    player.seekTo(
        newTime,
        true
    );


    isSeeking = false;

}


seekBar.addEventListener(
    "change",
    finishSeeking
);


seekBar.addEventListener(
    "mouseup",
    finishSeeking
);


seekBar.addEventListener(
    "touchend",
    finishSeeking
);


/*
|--------------------------------------------------------------------------
| Volume
|--------------------------------------------------------------------------
*/

document
    .getElementById(
        "volumeControl"
    )
    .addEventListener(
        "input",
        event => {

            if (
                !player ||
                !playerReady
            ) {

                return;

            }


            player.setVolume(
                Number(
                    event.target.value
                )
            );

        }
    );


/*
|--------------------------------------------------------------------------
| Previous
|--------------------------------------------------------------------------
*/

document
    .getElementById(
        "previousButton"
    )
    .addEventListener(
        "click",
        playPrevious
    );


/*
|--------------------------------------------------------------------------
| Play / Pause
|--------------------------------------------------------------------------
*/

document
    .getElementById(
        "playButton"
    )
    .addEventListener(
        "click",
        togglePlayPause
    );


/*
|--------------------------------------------------------------------------
| Next
|--------------------------------------------------------------------------
*/

document
    .getElementById(
        "nextButton"
    )
    .addEventListener(
        "click",
        playNext
    );


/*
|--------------------------------------------------------------------------
| Search
|--------------------------------------------------------------------------
*/

async function searchYouTube(query) {

    query =
        query.trim();


    if (!query) {

        return;

    }


    const resultsContainer =
        document.getElementById(
            "searchResults"
        );


    resultsContainer.innerHTML = `

        <div class="empty-message">

            Searching...

        </div>

    `;


    try {

        const response =
            await fetch(
                `/api/search?q=${encodeURIComponent(
                    query
                )}`
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Search failed"
            );

        }


        displaySearchResults(
            data.items
        );


    } catch (error) {

        console.error(
            "Search error:",
            error
        );


        resultsContainer.innerHTML = `

            <div class="empty-message">

                Search failed:
                ${escapeHtml(
                    error.message
                )}

            </div>

        `;

    }

}


/*
|--------------------------------------------------------------------------
| Display search results
|--------------------------------------------------------------------------
*/

function displaySearchResults(items) {

    const container =
        document.getElementById(
            "searchResults"
        );


    container.innerHTML = "";


    if (
        !items ||
        items.length === 0
    ) {

        container.innerHTML = `

            <div class="empty-message">

                No songs found.

            </div>

        `;

        return;

    }


    items.forEach(
        song => {


            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "song-card";


            card.innerHTML = `

                <img
                    src="${escapeHtml(
                        song.thumbnail
                    )}"
                    alt=""
                >


                <div class="song-info">


                    <div
                        class="song-title"
                    >
                        ${escapeHtml(
                            song.title
                        )}
                    </div>


                    <div
                        class="song-channel"
                    >
                        ${escapeHtml(
                            song.channel
                        )}
                    </div>


                </div>

            `;


            /*
             * Click song.
             */

            card.addEventListener(
                "click",
                () => {


                    /*
                     * Add to playlist.
                     */

                    addToPlaylist(
                        song
                    );


                    /*
                     * Find playlist index.
                     */

                    const index =
                        playlist.findIndex(
                            item =>
                                item.videoId ===
                                song.videoId
                        );


                    /*
                     * Play.
                     */

                    playSong(
                        index
                    );

                }
            );


            container.appendChild(
                card
            );

        }
    );

}


/*
|--------------------------------------------------------------------------
| Search button
|--------------------------------------------------------------------------
*/

document
    .getElementById(
        "searchButton"
    )
    .addEventListener(
        "click",
        () => {

            searchYouTube(
                document
                    .getElementById(
                        "searchInput"
                    )
                    .value
            );

        }
    );


/*
|--------------------------------------------------------------------------
| Search using Enter
|--------------------------------------------------------------------------
*/

document
    .getElementById(
        "searchInput"
    )
    .addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Enter"
            ) {

                searchYouTube(
                    event.target.value
                );

            }

        }
    );


/*
|--------------------------------------------------------------------------
| Escape HTML
|--------------------------------------------------------------------------
*/

function escapeHtml(value) {

    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}


/*
|--------------------------------------------------------------------------
| Pig button
|--------------------------------------------------------------------------
*/

const pigButton =
    document.getElementById(
        "pig-button"
    );


pigButton.addEventListener(
    "click",
    () => {

        togglePlayPause();

    }
);


/* =========================================================
   HIDE CONTENT
   ========================================================= */

function hideContent() {

    if (!mainContent) {
        return;
    }


    mainContent.classList.add(
        "content-hidden"
    );


    contentHidden = true;


    if (contentToggleButton) {

        contentToggleButton.textContent =
            "☰";

        contentToggleButton.title =
            "Show content";

        contentToggleButton.setAttribute(
            "aria-label",
            "Show content"
        );

    }

}


/* =========================================================
   SHOW CONTENT
   ========================================================= */

function showContent() {

    if (!mainContent) {
        return;
    }


    mainContent.classList.remove(
        "content-hidden"
    );


    contentHidden = false;


    if (contentToggleButton) {

        contentToggleButton.textContent =
            "✕";

        contentToggleButton.title =
            "Hide content";

        contentToggleButton.setAttribute(
            "aria-label",
            "Hide content"
        );

    }

}


/* =========================================================
   TOGGLE CONTENT
   ========================================================= */

function toggleContent() {

    if (contentHidden) {

        showContent();

    } else {

        hideContent();

    }

}


/* =========================================================
   BUTTON CLICK
   ========================================================= */

if (contentToggleButton) {

    contentToggleButton.addEventListener(
        "click",
        toggleContent
    );

}


/* =========================================================
   PLAYER STATE SYNC
   ========================================================= */

function onPlayerStateChange(event) {

    const musicPlayer =
        document.querySelector(
            ".music-player"
        );


    if (
        !musicPlayer ||
        !window.YT ||
        !YT.PlayerState
    ) {

        return;

    }


    if (
        event.data ===
        YT.PlayerState.PLAYING
    ) {

        document.body.classList.add(
            "song-playing"
        );

        musicPlayer.classList.add(
            "playing"
        );

    } else {

        document.body.classList.remove(
            "song-playing"
        );

        musicPlayer.classList.remove(
            "playing"
        );

    }

}
function onPlayerStateChange(event) {

    const musicPlayer =
        document.querySelector(
            ".music-player"
        );

    if (
        !musicPlayer ||
        !window.YT ||
        !YT.PlayerState
    ) {

        return;

    }


    if (
        event.data ===
        YT.PlayerState.PLAYING
    ) {

        document.body.classList.add(
            "song-playing"
        );

        musicPlayer.classList.add(
            "playing"
        );

    } else {

        document.body.classList.remove(
            "song-playing"
        );

        musicPlayer.classList.remove(
            "playing"
        );

    }

}