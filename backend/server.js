const path = require("path");
const express = require("express");
const cors = require("cors");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3000;
const ANAKIN_BASE_URL = (process.env.ANAKIN_BASE_URL || "https://api.anakin.io").replace(/\/+$/, "");
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");

app.use(cors());
app.use(express.json());

// Serve the UI from the same origin as the API -> no hardcoded host/port in the browser
app.use(express.static(FRONTEND_DIR));

app.get("/api/health", (req, res) => {
    res.json({
        status: "online",
        agent: "AgentForge",
        anakinKeyConfigured: Boolean(process.env.ANAKIN_API_KEY)
    });
});

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

app.post("/api/agent", async (req, res) => {
    try {
        const { task } = req.body;

        if (!task) {
            return res.status(400).json({
                error: "Task is required"
            });
        }

        if (!process.env.ANAKIN_API_KEY) {
            return res.status(500).json({
                error: "ANAKIN_API_KEY is not set. Add it to backend/.env and restart."
            });
        }

        console.log("\n==============================");
        console.log("Starting AgentForge...");
        console.log("Task:", task);
        console.log("==============================");

        const submitResponse = await fetch(
            `${ANAKIN_BASE_URL}/v1/agentic-search`,
            {
                method: "POST",
                headers: {
                    "X-API-Key": process.env.ANAKIN_API_KEY,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    prompt: task
                })
            }
        );

        const submitData = await submitResponse.json();

        console.log("Anakin submission:", submitData);

        if (!submitResponse.ok) {
            return res.status(submitResponse.status).json({
                error: submitData.message || "Anakin API error",
                details: submitData
            });
        }

        const jobId = submitData.job_id || submitData.id;

        if (!jobId) {
            return res.status(500).json({
                error: "Anakin did not return a job ID",
                details: submitData
            });
        }

        let result = null;

        for (let attempt = 1; attempt <= 24; attempt++) {
            console.log(`Checking research status... ${attempt}/24`);

            await sleep(5000);

            const pollResponse = await fetch(
                `${ANAKIN_BASE_URL}/v1/agentic-search/${jobId}`,
                {
                    method: "GET",
                    headers: {
                        "X-API-Key": process.env.ANAKIN_API_KEY
                    }
                }
            );

            const pollData = await pollResponse.json();

            console.log("Status:", pollData.status);

            if (!pollResponse.ok) {
                return res.status(pollResponse.status).json({
                    error: pollData.message || "Failed to check research",
                    details: pollData
                });
            }

            result = pollData;

            if (
                pollData.status === "completed" ||
                pollData.status === "complete" ||
                pollData.status === "failed"
            ) {
                break;
            }
        }

        if (!result) {
            return res.status(500).json({
                error: "No result received from Anakin"
            });
        }

        if (
            result.status === "failed"
        ) {
            return res.status(500).json({
                error: "Agent research failed",
                details: result
            });
        }

        console.log("Final Anakin result received.");

        let report = result.generatedJson || result.result || result;

        if (typeof report === "string") {
            report = {
                summary: report
            };
        }

        const summary =
            report.summary ||
            report.answer ||
            report.content ||
            report.report ||
            result.answer ||
            "Research completed successfully.";

        let sources =
            report.sources ||
            report.results ||
            result.sources ||
            result.results ||
            [];

        if (!Array.isArray(sources)) {
            sources = [];
        }

        const opportunities = sources.map((item, index) => ({
            title:
                item.title ||
                item.name ||
                `Research Source ${index + 1}`,
            description:
                item.description ||
                item.snippet ||
                item.summary ||
                "",
            url:
                item.url ||
                item.link ||
                item.website ||
                ""
        }));

        res.json({
            success: true,
            task,
            status: result.status,
            jobId,
            agentSteps: [
                "Received objective",
                "Refined research task",
                "Searched the live web",
                "Analyzed sources",
                "Prepared recommendations"
            ],
            summary,
            opportunities
        });

    } catch (error) {
        console.error("SERVER ERROR:", error);

        res.status(500).json({
            error: error.message
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`AgentForge running at http://0.0.0.0:${PORT}`);
});
