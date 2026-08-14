const axios = require("axios");

module.exports = async (req, res) => {
    try {
        const query = req.query.q;

        if (!query || !query.trim()) {
            return res.status(400).json({
                error: "Search query is required"
            });
        }

        const apiKey = process.env.YOUTUBE_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                error: "YOUTUBE_API_KEY is not configured"
            });
        }

        const response = await axios.get(
            "https://www.googleapis.com/youtube/v3/search",
            {
                params: {
                    part: "snippet",
                    q: query,
                    type: "video",
                    maxResults: 20,
                    videoEmbeddable: "true",
                    key: apiKey
                }
            }
        );

        const items = response.data.items
            .filter(item =>
                item.id &&
                item.id.videoId
            )
            .map(item => ({
                videoId: item.id.videoId,

                title: item.snippet.title,

                channel: item.snippet.channelTitle,

                thumbnail:
                    item.snippet.thumbnails?.medium?.url ||
                    item.snippet.thumbnails?.default?.url ||
                    ""
            }));

        return res.status(200).json({
            items
        });

    } catch (error) {

        console.error(
            error.response?.data ||
            error.message
        );

        return res.status(500).json({
            error:
                error.response?.data?.error?.message ||
                "YouTube search failed"
        });
    }
};
