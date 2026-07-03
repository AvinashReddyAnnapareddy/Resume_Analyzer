const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Initialize Gemini API client
const apiKey = process.env.GEMINI_API_KEY;
let genAI = null;

if (apiKey && apiKey !== 'your_gemini_api_key_here') {
  genAI = new GoogleGenerativeAI(apiKey);
}

/**
 * Analyzes resume text against a job description using Gemini AI.
 * @param {string} resumeText - Extracted plain text from the resume
 * @param {string} jobDescription - Target job description text
 * @returns {Promise<object>} Analysis results containing atsScore, missingSkills, keywordSuggestions, and improvementTips
 */
async function analyzeResume(resumeText, jobDescription) {
  if (!genAI) {
    // Return dummy response if API key is not configured yet
    console.warn('⚠️ Gemini API key is missing or using placeholder. Returning mock analysis.');
    return getMockAnalysis(resumeText, jobDescription);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
You are an expert technical recruiter and ATS (Applicant Tracking System) optimizer.
Your task is to analyze the following candidate resume text against the provided job description.
Be critical, realistic, and constructive.

---
[CANDIDATE RESUME TEXT]
${resumeText}

---
[TARGET JOB DESCRIPTION]
${jobDescription}
---

Provide a comprehensive analysis of how well the candidate's resume matches the job description.
You MUST respond with a single valid JSON object containing exactly the following keys:
1. "atsScore" (number between 0 and 100 representing how well the resume matches the job description)
2. "missingSkills" (array of strings containing important skills/tools mentioned in the job description that are missing from the resume)
3. "keywordSuggestions" (array of strings containing important keywords/buzzwords from the job description that should be integrated into the resume)
4. "improvementTips" (array of strings containing highly actionable tips to improve their resume, quantify achievements, or reformat sections to match this job)

Rules:
- Respond ONLY with the JSON object.
- Do NOT add markdown blocks like \`\`\`json or \`\`\`. Just raw JSON string.
- Make sure the JSON is perfectly valid and can be parsed with JSON.parse().
`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let responseText = response.text().trim();

    // Clean up markdown block wraps if the AI included them despite instructions
    if (responseText.startsWith('```')) {
      responseText = responseText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    }

    try {
      const parsedData = JSON.parse(responseText);
      
      // Ensure all fields are formatted properly
      return {
        atsScore: Number(parsedData.atsScore) || 50,
        missingSkills: Array.isArray(parsedData.missingSkills) ? parsedData.missingSkills : [],
        keywordSuggestions: Array.isArray(parsedData.keywordSuggestions) ? parsedData.keywordSuggestions : [],
        improvementTips: Array.isArray(parsedData.improvementTips) ? parsedData.improvementTips : []
      };
    } catch (parseError) {
      console.error('Failed to parse AI JSON response:', responseText);
      throw new Error('AI returned an invalid JSON structure.');
    }
  } catch (error) {
    console.error('Gemini API Error:', error);
    throw error;
  }
}

/**
 * Returns a robust mock response if the user has not configured their API key yet.
 * This ensures the application works instantly and beautifully even before entering credentials!
 */
function getMockAnalysis(resumeText, jobDescription) {
  // Simple check for overlap words to make mock look slightly dynamic
  const jdLower = jobDescription.toLowerCase();
  const resLower = resumeText.toLowerCase();

  const commonSkills = ['react', 'node', 'express', 'mysql', 'javascript', 'typescript', 'aws', 'docker', 'python', 'java', 'git'];
  const missing = [];
  const suggestions = [];

  commonSkills.forEach(skill => {
    if (jdLower.includes(skill) && !resLower.includes(skill)) {
      missing.push(skill.charAt(0).toUpperCase() + skill.slice(1));
      suggestions.push(skill.toUpperCase());
    }
  });

  if (missing.length === 0) {
    missing.push('System Architecture', 'CI/CD Pipelines');
    suggestions.push('Kubernetes', 'AWS Lambda');
  }

  const score = Math.floor(Math.random() * (85 - 55) + 55); // Random realistic score between 55 and 85

  return {
    atsScore: score,
    missingSkills: missing,
    keywordSuggestions: suggestions,
    improvementTips: [
      'Your resume lacks concrete metrics. Add numbers (e.g., "improved loading speed by 40%", "managed 5-person team").',
      'The formatting is missing key modern technologies that this job description values highly.',
      'Tailor your Summary statement to explicitly mention alignment with the target role.',
      '⚠️ Note: This is a demo analysis. Please configure your GEMINI_API_KEY in the backend/.env file to get true AI insights!'
    ]
  };
}

module.exports = { analyzeResume };
