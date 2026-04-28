const express = require("express");
const axios = require("axios");
const cors = require("cors");

const app = express();

// ✅ CORS
app.use(cors({
  origin: "http://localhost:3000"
}));

app.get("/analyze", async (req, res) => {
  const { url } = req.query;

  try {
    // ✅ Validate URL
    if (!url || !url.includes("github.com")) {
      return res.status(400).json({ error: "Invalid GitHub URL" });
    }

    const parts = url.split("github.com/")[1].split("/");
    const owner = parts[0];
    const repo = parts[1];

    // 🔥 FORCE NO-CACHE REQUEST
    const headers = {
      "Cache-Control": "no-cache",
      "Pragma": "no-cache"
    };

    // ✅ Fetch fresh repo data
    const repoData = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}`,
      { headers }
    );

    const languages = await axios.get(
      `https://api.github.com/repos/${owner}/${repo}/languages`,
      { headers }
    );

    // 🧠 ANALYSIS LOGIC
    let score = 100;
    let issues = [];
    let suggestions = [];

    if (!repoData.data.description) {
      score -= 10;
      issues.push("No project description");
      suggestions.push("Add a proper project description");
    }

    if (repoData.data.stargazers_count < 10) {
      score -= 5;
      suggestions.push("Increase project visibility (more stars)");
    }

    if (repoData.data.forks_count < 5) {
      score -= 5;
      suggestions.push("Improve project usefulness to get more forks");
    }

    if (Object.keys(languages.data).length === 1) {
      suggestions.push("Consider using multiple technologies");
    }

    score = Math.max(score, 0);

    if (suggestions.length === 0) {
      suggestions.push("Great project! Keep maintaining quality 🚀");
    }

    // 🔥 ALWAYS SEND FRESH OBJECT
    res.json({
      name: repoData.data.name,
      stars: repoData.data.stargazers_count,
      forks: repoData.data.forks_count,
      languages: { ...languages.data }, // 🔥 important fix
      score,
      issues: [...issues],              // 🔥 force new array
      suggestions: [...suggestions]     // 🔥 force new array
    });

  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      error: "Failed to analyze repository"
    });
  }
});

// ✅ Start server
app.listen(5000, () => {
  console.log("Server running on port 5000");
});