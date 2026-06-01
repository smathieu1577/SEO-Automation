import React, { useState } from 'react';
import { Rocket, Globe, Search, CheckCircle, AlertCircle, XCircle, Loader2, Star, ChevronDown, ChevronUp, ExternalLink, Target, FileText, Link2, Zap } from 'lucide-react';

const SEOReviewTool = () => {
  const [url, setUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [expandedSections, setExpandedSections] = useState({});
  const [progress, setProgress] = useState(0);

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const analyzeSEO = async () => {
    if (!url.trim()) {
      setError('Please enter a valid URL');
      return;
    }

    setIsAnalyzing(true);
    setError('');
    setReport(null);
    setProgress(0);

    const progressInterval = setInterval(() => {
      setProgress(prev => Math.min(prev + Math.random() * 10, 85));
    }, 600);

    try {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 4000,
          tools: [{ type: 'web_search_20250305', name: 'web_search' }],
          messages: [{
            role: 'user',
            content: `You are an expert SEO analyst. Analyze this website: ${url}

Use web_search to examine the website, then provide a JSON SEO audit.

IMPORTANT: Your response must contain ONLY valid JSON, no other text. Use this exact format:

{
  "website": "${url}",
  "overallScore": 20,
  "overallGrade": "B",
  "summary": "Brief 2-3 sentence summary of findings.",
  "sections": {
    "titleTag": {
      "score": 3,
      "maxScore": 4,
      "status": "good",
      "current": "The actual title tag found",
      "characterCount": 55,
      "findings": ["Finding 1", "Finding 2"],
      "recommendation": "Specific recommendation"
    },
    "metaDescription": {
      "score": 3,
      "maxScore": 4,
      "status": "good",
      "current": "The actual meta description found",
      "characterCount": 150,
      "findings": ["Finding 1", "Finding 2"],
      "recommendation": "Specific recommendation"
    },
    "keywordOptimization": {
      "score": 4,
      "maxScore": 5,
      "status": "good",
      "primaryKeyword": "main keyword identified",
      "findings": ["Finding 1", "Finding 2"],
      "recommendation": "Specific recommendation"
    },
    "contentStructure": {
      "score": 4,
      "maxScore": 6,
      "status": "good",
      "findings": ["Finding 1", "Finding 2"],
      "recommendation": "Specific recommendation"
    },
    "featuredSnippet": {
      "score": 2,
      "maxScore": 4,
      "status": "needs-work",
      "findings": ["Finding 1", "Finding 2"],
      "opportunities": ["Opportunity 1", "Opportunity 2"],
      "recommendation": "Specific recommendation"
    },
    "internalLinking": {
      "score": 3,
      "maxScore": 4,
      "status": "good",
      "findings": ["Finding 1", "Finding 2"],
      "recommendation": "Specific recommendation"
    },
    "technicalSEO": {
      "score": 2,
      "maxScore": 3,
      "status": "good",
      "findings": ["Finding 1", "Finding 2"],
      "recommendation": "Specific recommendation"
    }
  },
  "priorityFixes": {
    "high": [{"issue": "Issue description", "impact": "Why it matters", "fix": "How to fix"}],
    "medium": [{"issue": "Issue description", "fix": "How to fix"}],
    "low": [{"issue": "Issue description", "fix": "How to fix"}]
  }
}

Status values: "excellent" (green), "good" (yellow), "needs-work" (red)
Grade values: A (25-30), B (20-24), C (15-19), D (10-14), F (0-9)

Analyze the actual website and fill in real data. Output ONLY the JSON.`
          }]
        })
      });

      clearInterval(progressInterval);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API error: ${response.status}`);
      }

      const data = await response.json();
      setProgress(95);

      // Extract text content from all text blocks
      let textContent = '';
      if (data.content && Array.isArray(data.content)) {
        for (const block of data.content) {
          if (block.type === 'text' && block.text) {
            textContent += block.text + '\n';
          }
        }
      }

      if (!textContent.trim()) {
        throw new Error('No text response received from the API');
      }

      // Try to find JSON in the response
      let parsedReport = null;
      
      // Method 1: Try to find JSON object with regex
      const jsonMatch = textContent.match(/\{[\s\S]*"website"[\s\S]*"sections"[\s\S]*\}/);
      if (jsonMatch) {
        try {
          parsedReport = JSON.parse(jsonMatch[0]);
        } catch (e) {
          console.log('JSON parse attempt 1 failed:', e.message);
        }
      }

      // Method 2: Try to extract from markdown code blocks
      if (!parsedReport) {
        const codeBlockMatch = textContent.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (codeBlockMatch) {
          try {
            parsedReport = JSON.parse(codeBlockMatch[1].trim());
          } catch (e) {
            console.log('JSON parse attempt 2 failed:', e.message);
          }
        }
      }

      // Method 3: Try the whole text as JSON
      if (!parsedReport) {
        try {
          parsedReport = JSON.parse(textContent.trim());
        } catch (e) {
          console.log('JSON parse attempt 3 failed:', e.message);
        }
      }

      if (!parsedReport || !parsedReport.sections) {
        console.log('Raw response:', textContent.substring(0, 500));
        throw new Error('Could not parse SEO analysis. The AI response was not in the expected format.');
      }

      setProgress(100);
      setReport(parsedReport);
      setExpandedSections({
        titleTag: true,
        metaDescription: true,
        keywordOptimization: true,
        contentStructure: false,
        featuredSnippet: false,
        internalLinking: false,
        technicalSEO: false
      });

    } catch (err) {
      clearInterval(progressInterval);
      console.error('Analysis error:', err);
      setError(err.message || 'Failed to analyze website. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'excellent': return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'good': return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      default: return <XCircle className="w-5 h-5 text-red-600" />;
    }
  };

  const getStatusBorder = (status) => {
    switch (status) {
      case 'excellent': return 'border-l-green-600';
      case 'good': return 'border-l-yellow-500';
      default: return 'border-l-red-500';
    }
  };

  const getGradeStyle = (grade) => {
    switch (grade) {
      case 'A': return 'bg-green-600';
      case 'B': return 'bg-green-500';
      case 'C': return 'bg-yellow-500';
      case 'D': return 'bg-orange-500';
      default: return 'bg-red-500';
    }
  };

  const sectionIcons = {
    titleTag: <FileText className="w-5 h-5" />,
    metaDescription: <FileText className="w-5 h-5" />,
    keywordOptimization: <Target className="w-5 h-5" />,
    contentStructure: <FileText className="w-5 h-5" />,
    featuredSnippet: <Star className="w-5 h-5" />,
    internalLinking: <Link2 className="w-5 h-5" />,
    technicalSEO: <Zap className="w-5 h-5" />
  };

  const sectionTitles = {
    titleTag: 'Title Tag',
    metaDescription: 'Meta Description',
    keywordOptimization: 'Keyword Optimization',
    contentStructure: 'Content Structure',
    featuredSnippet: 'Featured Snippet',
    internalLinking: 'Internal Linking',
    technicalSEO: 'Technical SEO'
  };

  return (
    <div className="min-h-screen bg-white text-black">
      <div className="max-w-3xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-2 mb-3">
            <Rocket className="w-8 h-8" />
            <h1 className="text-3xl font-bold tracking-tight">SEO Review Tool</h1>
          </div>
          <p className="text-gray-600">
            Get a comprehensive SEO audit for any website
          </p>
        </div>

        {/* Input Section */}
        <div className="mb-10">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Website URL
          </label>
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Globe className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://example.com"
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg text-black bg-white focus:outline-none focus:ring-2 focus:ring-black focus:border-black transition-all"
                onKeyPress={(e) => e.key === 'Enter' && analyzeSEO()}
              />
            </div>
            <button
              onClick={analyzeSEO}
              disabled={isAnalyzing}
              className="px-6 py-3 bg-black hover:bg-gray-800 rounded-lg font-medium text-white flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing
                </>
              ) : (
                <>
                  <Search className="w-5 h-5" />
                  Analyze
                </>
              )}
            </button>
          </div>

          {/* Progress bar */}
          {isAnalyzing && (
            <div className="mt-4">
              <div className="flex justify-between text-sm text-gray-500 mb-1">
                <span>Scanning website...</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-black transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-start gap-2">
              <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium">Analysis Failed</p>
                <p className="text-sm mt-1">{error}</p>
                <p className="text-sm mt-2 text-red-600">Try again or check if the URL is accessible.</p>
              </div>
            </div>
          )}
        </div>

        {/* Results */}
        {report && (
          <div className="space-y-6">
            {/* Overall Score Card */}
            <div className="border border-gray-200 rounded-xl p-6">
              <div className="flex items-start gap-6">
                <div className={`w-20 h-20 rounded-xl ${getGradeStyle(report.overallGrade)} flex items-center justify-center flex-shrink-0`}>
                  <div className="text-center text-white">
                    <div className="text-3xl font-bold">{report.overallGrade}</div>
                    <div className="text-xs opacity-80">{report.overallScore}/30</div>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-xl font-bold mb-2">SEO Audit Results</h2>
                  <p className="text-gray-600 mb-3">{report.summary}</p>
                  <a 
                    href={report.website.startsWith('http') ? report.website : `https://${report.website}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-800 hover:underline text-sm font-medium break-all"
                  >
                    <ExternalLink className="w-4 h-4 flex-shrink-0" />
                    {report.website}
                  </a>
                </div>
              </div>
            </div>

            {/* Section Cards */}
            <div className="space-y-3">
              {report.sections && Object.entries(report.sections).map(([key, section]) => (
                section && (
                  <div
                    key={key}
                    className={`border border-gray-200 rounded-lg overflow-hidden border-l-4 ${getStatusBorder(section.status)}`}
                  >
                    <button
                      onClick={() => toggleSection(key)}
                      className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-gray-500">{sectionIcons[key]}</span>
                        <span className="font-semibold">{sectionTitles[key]}</span>
                        {getStatusIcon(section.status)}
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="text-lg font-bold">{section.score}</span>
                          <span className="text-gray-400">/{section.maxScore}</span>
                        </div>
                        {expandedSections[key] ? (
                          <ChevronUp className="w-5 h-5 text-gray-400" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                    </button>

                    {expandedSections[key] && (
                      <div className="px-4 pb-4 border-t border-gray-100">
                        <div className="pt-4 space-y-4">
                          {/* Current value if exists */}
                          {section.current && (
                            <div className="bg-gray-50 rounded-lg p-3">
                              <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Current</div>
                              <div className="text-gray-800 text-sm font-mono break-all">{section.current}</div>
                              {section.characterCount && (
                                <div className="text-xs text-gray-500 mt-1">{section.characterCount} characters</div>
                              )}
                            </div>
                          )}

                          {/* Primary keyword if exists */}
                          {section.primaryKeyword && (
                            <div className="bg-gray-100 rounded-lg p-3">
                              <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Primary Keyword</div>
                              <div className="font-medium">{section.primaryKeyword}</div>
                            </div>
                          )}

                          {/* Findings */}
                          {section.findings && section.findings.length > 0 && (
                            <div>
                              <div className="text-xs text-gray-500 uppercase tracking-wide mb-2">Findings</div>
                              <ul className="space-y-1.5">
                                {section.findings.map((finding, i) => (
                                  <li key={i} className="flex items-start gap-2 text-gray-700 text-sm">
                                    <span className="text-gray-400 mt-0.5">•</span>
                                    {finding}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Opportunities if exists */}
                          {section.opportunities && section.opportunities.length > 0 && (
                            <div>
                              <div className="text-xs text-gray-500 uppercase tracking-wide mb-2">Opportunities</div>
                              <ul className="space-y-1.5">
                                {section.opportunities.map((opp, i) => (
                                  <li key={i} className="flex items-start gap-2 text-green-700 text-sm">
                                    <Star className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                    {opp}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Recommendation */}
                          {section.recommendation && (
                            <div className="bg-black text-white rounded-lg p-3">
                              <div className="text-xs uppercase tracking-wide mb-1 opacity-70">Recommendation</div>
                              <div className="text-sm">{section.recommendation}</div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )
              ))}
            </div>

            {/* Priority Fixes */}
            {report.priorityFixes && (
              <div className="border border-gray-200 rounded-xl p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Priority Fixes
                </h3>

                <div className="space-y-5">
                  {/* High Priority */}
                  {report.priorityFixes.high && report.priorityFixes.high.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                        <span className="font-semibold text-sm">High Priority</span>
                      </div>
                      <div className="space-y-2">
                        {report.priorityFixes.high.map((fix, i) => (
                          <div key={i} className="bg-red-50 border border-red-100 rounded-lg p-3">
                            <div className="font-medium text-sm">{fix.issue}</div>
                            {fix.impact && <div className="text-red-600 text-xs mt-1">{fix.impact}</div>}
                            <div className="text-gray-600 text-sm mt-1">→ {fix.fix}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Medium Priority */}
                  {report.priorityFixes.medium && report.priorityFixes.medium.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-yellow-500" />
                        <span className="font-semibold text-sm">Medium Priority</span>
                      </div>
                      <div className="space-y-2">
                        {report.priorityFixes.medium.map((fix, i) => (
                          <div key={i} className="bg-yellow-50 border border-yellow-100 rounded-lg p-3">
                            <div className="font-medium text-sm">{fix.issue}</div>
                            <div className="text-gray-600 text-sm mt-1">→ {fix.fix}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Low Priority */}
                  {report.priorityFixes.low && report.priorityFixes.low.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                        <span className="font-semibold text-sm">Low Priority</span>
                      </div>
                      <div className="space-y-2">
                        {report.priorityFixes.low.map((fix, i) => (
                          <div key={i} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                            <div className="font-medium text-sm">{fix.issue}</div>
                            <div className="text-gray-600 text-sm mt-1">→ {fix.fix}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* CTA */}
            <div className="text-center py-6">
              <div className="border border-gray-200 rounded-xl p-8">
                <h3 className="text-xl font-bold mb-2">Need help implementing these fixes?</h3>
                <p className="text-gray-600 mb-4">
                  Get Steeves SEO assistance to improve your rankings.
                </p>
                <a
                  href="#"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-black hover:bg-gray-800 rounded-lg font-medium text-white transition-colors"
                >
                  Get a Free Analysis
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-gray-400 text-sm mt-12">
          <p>Powered by Steeves Mathieu</p>
        </div>
      </div>
    </div>
  );
};

export default SEOReviewTool;
