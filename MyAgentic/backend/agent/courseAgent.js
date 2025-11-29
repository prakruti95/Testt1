// LangChain agent for course recommendations using Gemini

const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const Course = require('../model/Course');

// Initialize Gemini model
const model = new ChatGoogleGenerativeAI({
  modelName: 'gemini-1.5-flash', // Updated model name
  temperature: 0.7, // Controls randomness (0 = deterministic, 1 = creative)
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
});

/**
 * Get course recommendations based on student profile
 * 
 * @param {Object} studentProfile - Student information (name, interests, level)
 * @returns {Array} Array of recommended course slugs with reasons
 */
async function getRecommendations(studentProfile) {
  try {
    // Get all courses from database
    const allCourses = await Course.find({});
    
    // Format courses for the prompt
    const coursesList = allCourses.map(course => 
      `- ${course.slug}: ${course.name} (${course.category}, ${course.duration}hrs, ₹${course.price})`
    ).join('\n');
    
    // Create prompt for Gemini
    const prompt = `You are a helpful course advisor. A student named "${studentProfile.name}" 
has interests in: ${studentProfile.interests.join(', ')} and is at "${studentProfile.level}" level.

Available courses:
${coursesList}

Based on the student's profile, recommend exactly 3 course slugs (just the slug names) 
that would be best for them. Return ONLY a JSON array like this:
["course-slug-1", "course-slug-2", "course-slug-3"]

Return only the JSON array, nothing else.`;

    // Call Gemini API
    const response = await model.invoke(prompt);
    const responseText = response.content.trim();
    
    // Parse JSON response
    let recommendedSlugs = [];
    try {
      // Extract JSON from response (handle markdown code blocks if present)
      const jsonMatch = responseText.match(/\[.*\]/);
      if (jsonMatch) {
        recommendedSlugs = JSON.parse(jsonMatch[0]);
      } else {
        recommendedSlugs = JSON.parse(responseText);
      }
    } catch (parseError) {
      console.error('Error parsing Gemini response:', parseError);
      // Fallback: return first 3 courses
      recommendedSlugs = allCourses.slice(0, 3).map(c => c.slug);
    }
    
    // Get full course details for recommended courses
    const recommendedCourses = await Course.find({ 
      slug: { $in: recommendedSlugs } 
    });
    
    // Add short reason for each recommendation
    const recommendations = recommendedCourses.map(course => ({
      slug: course.slug,
      name: course.name,
      category: course.category,
      duration: course.duration,
      price: course.price,
      reason: `Good match for ${studentProfile.interests.join(', ')} interests`
    }));
    
    return recommendations;
    
  } catch (error) {
    console.error('Error in getRecommendations:', error);
    throw error;
  }
}

module.exports = { getRecommendations };

