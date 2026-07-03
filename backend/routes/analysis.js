const express = require('express');
const router = express.Router();
const multer = require('multer');
const pdf = require('pdf-parse');
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');
const { analyzeResume } = require('../utils/aiAnalyzer');

// Configure multer to store uploaded files in memory
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // Limit size to 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files are supported!'), false);
    }
  }
});

// 1. ANALYZE RESUME (UPLOAD PDF + JOB DESCRIPTION)
router.post('/analyze', authMiddleware, upload.single('resume'), async (req, res) => {
  const { jobDescription } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: 'Please upload a resume PDF file.' });
  }

  if (!jobDescription || jobDescription.trim() === '') {
    return res.status(400).json({ error: 'Please provide a job description.' });
  }

  try {
    console.log(`Parsing PDF: ${req.file.originalname}`);
    
    // Parse the PDF buffer
    let pdfText = '';
    try {
      const parsedPdf = await pdf(req.file.buffer);
      pdfText = parsedPdf.text;
    } catch (parseErr) {
      console.error('PDF parsing error:', parseErr);
      return res.status(400).json({ error: 'Failed to read/parse the PDF file. It might be corrupt or encrypted.' });
    }

    if (!pdfText || pdfText.trim() === '') {
      return res.status(400).json({ error: 'Could not extract text from the PDF. Is it a scanned image instead of digital text?' });
    }

    console.log('Sending text to AI Analyzer...');
    
    // Get analysis from Gemini/Mock engine
    const analysisResult = await analyzeResume(pdfText, jobDescription);

    // Save Resume to Database
    const [resumeInsert] = await db.query(
      'INSERT INTO resumes (user_id, filename, extracted_text) VALUES (?, ?, ?)',
      [req.user.userId, req.file.originalname, pdfText]
    );
    const resumeId = resumeInsert.insertId;

    // Save Analysis results to Database
    // We serialize lists as JSON strings
    await db.query(
      'INSERT INTO analyses (resume_id, job_description, ats_score, missing_skills, keyword_suggestions, improvement_tips) VALUES (?, ?, ?, ?, ?, ?)',
      [
        resumeId,
        jobDescription,
        analysisResult.atsScore,
        JSON.stringify(analysisResult.missingSkills),
        JSON.stringify(analysisResult.keywordSuggestions),
        JSON.stringify(analysisResult.improvementTips)
      ]
    );

    res.status(200).json({
      message: 'Analysis completed successfully!',
      resumeId,
      filename: req.file.originalname,
      ...analysisResult
    });

  } catch (error) {
    console.error('Error during analysis route:', error);
    res.status(500).json({ error: 'An error occurred during resume analysis. Please try again.' });
  }
});

// 2. GET HISTORY FOR LOGGED-IN USER
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const query = `
      SELECT 
        a.id AS analysis_id,
        r.id AS resume_id,
        r.filename,
        a.ats_score,
        a.analyzed_at,
        LEFT(a.job_description, 100) AS job_description_snippet
      FROM analyses a
      JOIN resumes r ON a.resume_id = r.id
      WHERE r.user_id = ?
      ORDER BY a.analyzed_at DESC
    `;
    const [rows] = await db.query(query, [req.user.userId]);
    res.status(200).json({ history: rows });
  } catch (error) {
    console.error('Error fetching analysis history:', error);
    res.status(500).json({ error: 'Internal server error while fetching history.' });
  }
});

// 3. GET SPECIFIC ANALYSIS DETAILS
router.get('/history/:id', authMiddleware, async (req, res) => {
  const analysisId = req.params.id;
  try {
    const query = `
      SELECT 
        a.id AS analysis_id,
        r.id AS resume_id,
        r.filename,
        r.extracted_text,
        a.job_description,
        a.ats_score,
        a.missing_skills,
        a.keyword_suggestions,
        a.improvement_tips,
        a.analyzed_at
      FROM analyses a
      JOIN resumes r ON a.resume_id = r.id
      WHERE a.id = ? AND r.user_id = ?
    `;
    const [rows] = await db.query(query, [analysisId, req.user.userId]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Analysis record not found or access denied.' });
    }

    const record = rows[0];
    
    // Parse the JSON-serialized arrays back to JS arrays
    const responseData = {
      analysisId: record.analysis_id,
      resumeId: record.resume_id,
      filename: record.filename,
      jobDescription: record.job_description,
      atsScore: record.ats_score,
      analyzedAt: record.analyzed_at,
      missingSkills: JSON.parse(record.missing_skills || '[]'),
      keywordSuggestions: JSON.parse(record.keyword_suggestions || '[]'),
      improvementTips: JSON.parse(record.improvement_tips || '[]')
    };

    res.status(200).json(responseData);
  } catch (error) {
    console.error('Error fetching specific analysis:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

// 4. DELETE A PAST ANALYSIS
router.delete('/history/:id', authMiddleware, async (req, res) => {
  const analysisId = req.params.id;
  try {
    // Check if the record belongs to the user first (via JOIN)
    const [check] = await db.query(
      'SELECT r.id FROM analyses a JOIN resumes r ON a.resume_id = r.id WHERE a.id = ? AND r.user_id = ?',
      [analysisId, req.user.userId]
    );

    if (check.length === 0) {
      return res.status(404).json({ error: 'Analysis record not found or access denied.' });
    }

    // Delete the resume record, cascading delete will delete the analysis record automatically!
    const resumeId = check[0].id;
    await db.query('DELETE FROM resumes WHERE id = ?', [resumeId]);

    res.status(200).json({ message: 'Analysis record deleted successfully.' });
  } catch (error) {
    console.error('Error deleting analysis record:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
});

module.exports = router;
