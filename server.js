const express = require("express");
const path = require("path");
const axios = require("axios");
require("dotenv").config();

const app = express();

const PORT = process.env.PORT || 3000;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;


/*
|--------------------------------------------------------------------------
| Static files
|--------------------------------------------------------------------------
*/

app.use(
    express.static(
        path.join(__dirname, "public")
    )
);


/*
|--------------------------------------------------------------------------
| Health check
|--------------------------------------------------------------------------
*/

app.get("/api/health", (req, res) => {

    res.json({
        status: "ok",
        message: "MyMusic server is running"
    });

});


/*
|--------------------------------------------------------------------------
| YouTube Search
|--------------------------------------------------------------------------
*/

app.get("/api/search", async (req, res) => {

    try {

        const query = req.query.q;


        /*
        |------------------------------------------------------------------
        | Validate query
        |------------------------------------------------------------------
        */

        if (!query || !query.trim()) {

            return res.status(400).json({
                error: "Search query is required"
            });

        }


        /*
        |------------------------------------------------------------------
        | Validate API key
        |------------------------------------------------------------------
        */

        if (!YOUTUBE_API_KEY) {

            return res.status(500).json({
                error: "YOUTUBE_API_KEY is not configured"
            });

        }


        /*
        |------------------------------------------------------------------
        | Call YouTube API
        |------------------------------------------------------------------
        */

        const response = await axios.get(
            "https://www.googleapis.com/youtube/v3/search",
            {
                params: {

                    part: "snippet",

                    q: query,

                    type: "video",

                    maxResults: 20,

                    videoEmbeddable: "true",

                    key: YOUTUBE_API_KEY

                }
            }
        );


        /*
        |------------------------------------------------------------------
        | Convert response
        |------------------------------------------------------------------
        */

        const items =
            response.data.items
                .filter(item =>
                    item.id &&
                    item.id.videoId
                )
                .map(item => ({

                    videoId:
                        item.id.videoId,

                    title:
                        item.snippet.title,

                    channel:
                        item.snippet.channelTitle,

                    thumbnail:
                        item.snippet.thumbnails
                            ?.medium
                            ?.url ||
                        item.snippet.thumbnails
                            ?.default
                            ?.url ||
                        ""

                }));


        /*
        |------------------------------------------------------------------
        | Return results
        |------------------------------------------------------------------
        */

        res.json({
            items
        });


    } catch (error) {

        console.error(
            "YouTube API Error:"
        );

        console.error(
            error.response?.data ||
            error.message
        );


        res.status(500).json({

            error:
                error.response?.data
                    ?.error
                    ?.message ||
                "YouTube search failed"

        });

    }

});


/*
|--------------------------------------------------------------------------
| Start server
|--------------------------------------------------------------------------
*/

app.listen(PORT, () => {

    console.log("");
    console.log(
        "===================================="
    );

    console.log(
        ` MyMusic running at:`
    );

    console.log(
        ` http://localhost:${PORT}`
    );

    console.log(
        "===================================="
    );

    console.log("");

});