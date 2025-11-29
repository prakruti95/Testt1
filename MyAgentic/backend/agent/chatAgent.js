// Chat agent - handles natural language queries using Gemini
// This agent can understand user queries and perform actions

const { ChatGoogleGenerativeAI } = require('@langchain/google-genai');
const Course = require('../model/Course');
const Student = require('../model/Student');
const Enrollment = require('../model/Enrollment');

// Initialize Gemini model
const model = new ChatGoogleGenerativeAI({
  modelName: 'gemini-1.5-flash', // Updated model name
  temperature: 0.7,
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
});

/**
 * Process chat message and return AI response
 * Handles: list courses, recommend courses, enroll, office info
 */
async function processChatMessage(message, conversationHistory = []) {
  try {
    const lowerMessage = message.toLowerCase().trim();
    
    // Get all courses from database
    const allCourses = await Course.find({});
    
    // Handle simple queries directly (faster, no AI needed)
    if (lowerMessage.includes('course') && (lowerMessage.includes('list') || lowerMessage.includes('show') || lowerMessage.includes('all') || lowerMessage.includes('what'))) {
      const coursesText = allCourses.map(c => 
        `• **${c.name}**\n  Category: ${c.category}\n  Duration: ${c.duration} hours\n  Price: ₹${c.price}\n  Description: ${c.description}\n`
      ).join('\n');
      return {
        message: `Here are all our available courses:\n\n${coursesText}\n\nWould you like recommendations based on your interests?`,
        type: 'text'
      };
    }
    
    if (lowerMessage.includes('office') || lowerMessage.includes('address') || lowerMessage.includes('location')) {
      return {
        message: `📍 **Office Address:**\n123 Education Street\nAhmedabad, Gujarat - 380001\n\n⏰ **Batch Timings:**\n• Morning: 9:00 AM - 12:00 PM\n• Afternoon: 2:00 PM - 5:00 PM\n• Evening: 6:00 PM - 9:00 PM\n\n📅 Available: Monday to Saturday`,
        type: 'text'
      };
    }
    
    if (lowerMessage.includes('timing') || lowerMessage.includes('batch') || lowerMessage.includes('schedule')) {
      return {
        message: `⏰ **Batch Timings:**\n• Morning Batch: 9:00 AM - 12:00 PM\n• Afternoon Batch: 2:00 PM - 5:00 PM\n• Evening Batch: 6:00 PM - 9:00 PM\n\n📅 Classes available Monday to Saturday`,
        type: 'text'
      };
    }
    
    // Handle enrollment requests
    if (lowerMessage.includes('enroll') || lowerMessage.includes('sign up') || lowerMessage.includes('register')) {
      try {
        // Try to extract name, mobile, and course from message
        const enrollmentResult = await processEnrollment(message, allCourses, conversationHistory);
        return enrollmentResult;
      } catch (error) {
        console.error('Enrollment error:', error);
        return {
          message: `To enroll in a course, please provide:\n1. Your name\n2. Your mobile number (10 digits)\n3. The course you want to enroll in\n\nFor example: "I want to enroll in JavaScript Fundamentals, my name is John and mobile is 9876543210"\n\nI'll help you complete the enrollment process!`,
          type: 'text'
        };
      }
    }
    
    // Handle mobile number input (follow-up to enrollment)
    if (conversationHistory && conversationHistory.length > 0) {
      const lastBotMessage = conversationHistory[conversationHistory.length - 1]?.assistant || '';
      if (lastBotMessage.includes('mobile number') || lastBotMessage.includes('10-digit mobile')) {
        // User is providing mobile number after being asked
        const mobileMatch = message.match(/(\d{10})/) || message.match(/(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/);
        if (mobileMatch) {
          let mobile = mobileMatch[1].replace(/[-.\s]/g, '');
          if (mobile.length === 10) {
            // Extract student name and course from previous messages
            let studentName = 'Student';
            let courseName = null;
            
            for (let i = conversationHistory.length - 1; i >= 0; i--) {
              const prevMsg = conversationHistory[i]?.user || '';
              const nameMatch = prevMsg.match(/(?:my name is|i am|i'm|this is|call me|name)\s+(?:is\s+)?([a-z]+(?:\s+[a-z]+)?)/i) ||
                               prevMsg.match(/^([a-z]+(?:\s+[a-z]+)?)\s+(?:mobile|phone)/i);
              if (nameMatch && nameMatch[1] && !['mobile', 'phone', 'number'].includes(nameMatch[1].toLowerCase())) {
                studentName = nameMatch[1].trim();
              }
              
              // Check for course name in previous messages
              for (const course of allCourses) {
                if (prevMsg.toLowerCase().includes(course.name.toLowerCase())) {
                  courseName = course.name;
                  break;
                }
              }
              if (courseName) break;
            }
            
            if (courseName) {
              // We have name, mobile, and course - complete enrollment
              const enrollmentResult = await processEnrollment(`${studentName} mobile ${mobile} wants to enroll in ${courseName}`, allCourses, conversationHistory);
              return enrollmentResult;
            } else {
              // Have name and mobile, need course
              const courseList = allCourses.map(c => `• ${c.name}`).join('\n');
              return {
                message: `Perfect! I have:\n• Name: **${studentName}**\n• Mobile: **${mobile}**\n\nNow please tell me which course you'd like to enroll in:\n\n${courseList}\n\nJust say the course name.`,
                type: 'text'
              };
            }
          }
        }
      }
    }
    
    // Handle course name only (follow-up to enrollment request)
    // Check if previous message was about enrollment
    if (conversationHistory && conversationHistory.length > 0) {
      const lastBotMessage = conversationHistory[conversationHistory.length - 1]?.assistant || '';
      if (lastBotMessage.includes('course you\'d like to enroll') || lastBotMessage.includes('Just say the course name')) {
        // User is providing course name after being asked
        try {
          // Extract student name from previous messages
          let studentName = 'Student';
          for (let i = conversationHistory.length - 1; i >= 0; i--) {
            const prevMsg = conversationHistory[i]?.user || '';
            const nameMatch = prevMsg.match(/(?:my name is|i am|i'm|this is|call me)\s+([a-z]+(?:\s+[a-z]+)?)/i);
            if (nameMatch && nameMatch[1]) {
              studentName = nameMatch[1].trim();
              break;
            }
          }
          
          // Find course in current message
          const enrollmentResult = await processEnrollment(`${studentName} wants to enroll in ${message}`, allCourses, conversationHistory);
          return enrollmentResult;
        } catch (error) {
          console.error('Follow-up enrollment error:', error);
        }
      }
    }
    
    // Check if message is just a course name (user might be responding to enrollment prompt)
    const courseMatch = allCourses.find(course => {
      const courseNameLower = course.name.toLowerCase();
      const courseSlugLower = course.slug.toLowerCase();
      return message.toLowerCase().includes(courseNameLower) || 
             message.toLowerCase() === courseNameLower ||
             message.toLowerCase().includes(courseSlugLower);
    });
    
    if (courseMatch && (lowerMessage.length < 50)) {
      // Likely just a course name, treat as enrollment follow-up
      try {
        const enrollmentResult = await processEnrollment(`I want to enroll in ${courseMatch.name}`, allCourses, conversationHistory);
        return enrollmentResult;
      } catch (error) {
        // If enrollment fails, just show course info
        return {
          message: `**${courseMatch.name}**\n\n${courseMatch.description}\n\nCategory: ${courseMatch.category}\nDuration: ${courseMatch.duration} hours\nPrice: ₹${courseMatch.price}\n\nWould you like to enroll in this course? Just say "enroll me" or "I want to enroll".`,
          type: 'text'
        };
      }
    }
    
    // For recommendations - use smart matching first, then AI if needed
    if (lowerMessage.includes('recommend') || lowerMessage.includes('suggest') || lowerMessage.includes('interest') || lowerMessage.includes('which course') || lowerMessage.includes('what should i learn')) {
      // Smart keyword-based recommendations (fast, no AI needed)
      const programmingCourses = allCourses.filter(c => c.category === 'Programming');
      const designCourses = allCourses.filter(c => c.category === 'Design');
      const databaseCourses = allCourses.filter(c => c.category === 'Database');
      
      if (lowerMessage.includes('programming') || lowerMessage.includes('code') || lowerMessage.includes('develop') || lowerMessage.includes('javascript') || lowerMessage.includes('react') || lowerMessage.includes('node')) {
        const recs = programmingCourses.slice(0, 3).map(c => 
          `• **${c.name}**\n  ${c.description}\n  Duration: ${c.duration} hours | Price: ₹${c.price}`
        ).join('\n\n');
        return {
          message: `🎯 **Recommended Programming Courses for You:**\n\n${recs}\n\nThese courses will help you build strong programming and web development skills! Would you like to enroll in any of these?`,
          type: 'text'
        };
      }
      
      if (lowerMessage.includes('design') || lowerMessage.includes('ui') || lowerMessage.includes('ux') || lowerMessage.includes('web design')) {
        const recs = designCourses.slice(0, 3).map(c => 
          `• **${c.name}**\n  ${c.description}\n  Duration: ${c.duration} hours | Price: ₹${c.price}`
        ).join('\n\n');
        return {
          message: `🎨 **Recommended Design Courses for You:**\n\n${recs}\n\nThese courses will help you create beautiful and user-friendly designs! Would you like to enroll in any of these?`,
          type: 'text'
        };
      }
      
      if (lowerMessage.includes('database') || lowerMessage.includes('mongodb') || lowerMessage.includes('data')) {
        const recs = databaseCourses.length > 0 
          ? databaseCourses.map(c => `• **${c.name}** - ${c.description} (${c.duration}hrs, ₹${c.price})`).join('\n')
          : allCourses.filter(c => c.name.toLowerCase().includes('mongodb')).map(c => `• **${c.name}** - ${c.description} (${c.duration}hrs, ₹${c.price})`).join('\n');
        return {
          message: `💾 **Recommended Database Courses:**\n\n${recs}\n\nThese courses will help you master database management!`,
          type: 'text'
        };
      }
      
      if (lowerMessage.includes('beginner') || lowerMessage.includes('start') || lowerMessage.includes('new')) {
        const beginnerCourses = allCourses.filter(c => 
          c.name.toLowerCase().includes('fundamentals') || 
          c.name.toLowerCase().includes('basics') ||
          c.duration <= 40
        ).slice(0, 3);
        
        if (beginnerCourses.length > 0) {
          const recs = beginnerCourses.map(c => 
            `• **${c.name}**\n  ${c.description}\n  Duration: ${c.duration} hours | Price: ₹${c.price}`
          ).join('\n\n');
          return {
            message: `🌟 **Perfect Courses for Beginners:**\n\n${recs}\n\nThese courses are great for starting your learning journey! Would you like to enroll?`,
            type: 'text'
          };
        }
      }
      
      // Generic recommendation - show popular courses
      const popularCourses = allCourses
        .sort((a, b) => {
          // Prioritize shorter, cheaper courses for general recommendations
          const scoreA = (100 - a.duration) + (10000 - a.price) / 100;
          const scoreB = (100 - b.duration) + (10000 - b.price) / 100;
          return scoreB - scoreA;
        })
        .slice(0, 3);
      
      const recs = popularCourses.map(c => 
        `• **${c.name}**\n  ${c.description}\n  Category: ${c.category} | Duration: ${c.duration} hours | Price: ₹${c.price}`
      ).join('\n\n');
      
      return {
        message: `📚 **Recommended Courses for You:**\n\n${recs}\n\nThese are popular courses that many students enjoy! Would you like more details or to enroll in any of these?`,
        type: 'text'
      };
    }
    
    // Default: Use AI for other queries (with timeout)
    try {
      const coursesList = allCourses.map(course => 
        `- ${course.name}: ${course.description} (${course.category}, ${course.duration}hrs, ₹${course.price})`
      ).join('\n');

      const prompt = `You are a helpful course advisor. User asked: "${message}"

Available courses:
${coursesList}

Office: 123 Education Street, Ahmedabad. Timings: 9AM-9PM, Mon-Sat.

Respond helpfully and naturally.`;

      const response = await Promise.race([
        model.invoke(prompt),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 8000))
      ]);
      
      return {
        message: response.content.trim(),
        type: 'text'
      };
    } catch (aiError) {
      return {
        message: `I can help you with:\n\n• **List courses** - Ask "show courses" or "list all courses"\n• **Get recommendations** - Tell me your interests\n• **Office info** - Ask "office address" or "timings"\n• **Enroll** - Ask "how to enroll"\n\nWhat would you like to know?`,
        type: 'text'
      };
    }

  } catch (error) {
    console.error('Error in processChatMessage:', error);
    
    // Fallback: Provide basic responses without AI if API fails
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('course') && (lowerMessage.includes('list') || lowerMessage.includes('show') || lowerMessage.includes('all'))) {
      const allCourses = await Course.find({});
      const coursesText = allCourses.map(c => 
        `• ${c.name} - ${c.category} (${c.duration}hrs, ₹${c.price})`
      ).join('\n');
      return {
        message: `Here are all available courses:\n\n${coursesText}\n\nWould you like more details about any specific course?`,
        type: 'text'
      };
    }
    
    if (lowerMessage.includes('office') || lowerMessage.includes('address') || lowerMessage.includes('timing')) {
      return {
        message: `Office Address: 123 Education Street, Ahmedabad, Gujarat - 380001\n\nBatch Timings:\n• Morning: 9:00 AM - 12:00 PM\n• Afternoon: 2:00 PM - 5:00 PM\n• Evening: 6:00 PM - 9:00 PM\n\nAvailable: Monday to Saturday`,
        type: 'text'
      };
    }
    
    return {
      message: 'I apologize, but I\'m having trouble connecting to the AI service right now. However, I can still help you with:\n\n• Listing all courses - just ask "show courses"\n• Office information - ask "office address" or "timings"\n• Course details - ask about any specific course\n\nPlease try again in a moment.',
      type: 'error'
    };
  }
}

/**
 * Get course recommendations based on user message
 */
async function getRecommendationsFromChat(message, studentName = 'Student') {
  try {
    // Extract interests and level from message using AI
    const extractPrompt = `Extract student interests and level from this message: "${message}"
    
Return ONLY a JSON object with this format:
{
  "interests": ["interest1", "interest2"],
  "level": "Beginner" or "Intermediate" or "Advanced"
}

If information is missing, use defaults: interests: ["General"], level: "Beginner"`;

    const extractResponse = await model.invoke(extractPrompt);
    const extractText = extractResponse.content.trim();
    
    let studentProfile = { interests: ['General'], level: 'Beginner' };
    try {
      const jsonMatch = extractText.match(/\{.*\}/s);
      if (jsonMatch) {
        studentProfile = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      console.log('Using default profile');
    }

    // Get all courses
    const allCourses = await Course.find({});
    const coursesList = allCourses.map(course => 
      `- ${course.slug}: ${course.name} (${course.category}, ${course.duration}hrs, ₹${course.price})`
    ).join('\n');

    // Get recommendations
    const recommendPrompt = `A student named "${studentName}" has interests: ${studentProfile.interests.join(', ')} and is at "${studentProfile.level}" level.

Available courses:
${coursesList}

Recommend exactly 3 course slugs. Return ONLY JSON array: ["slug1", "slug2", "slug3"]`;

    const recommendResponse = await model.invoke(recommendPrompt);
    const recommendText = recommendResponse.content.trim();
    
    let recommendedSlugs = [];
    try {
      const jsonMatch = recommendText.match(/\[.*\]/);
      if (jsonMatch) {
        recommendedSlugs = JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      recommendedSlugs = allCourses.slice(0, 3).map(c => c.slug);
    }

    const recommendedCourses = await Course.find({ slug: { $in: recommendedSlugs } });
    
    return recommendedCourses.map(course => ({
      slug: course.slug,
      name: course.name,
      category: course.category,
      duration: course.duration,
      price: course.price
    }));

  } catch (error) {
    console.error('Error in getRecommendationsFromChat:', error);
    return [];
  }
}

/**
 * Process enrollment from chat message
 * Extracts student name and course name, creates enrollment
 */
async function processEnrollment(message, allCourses, conversationHistory = []) {
  try {
    // Extract student name FIRST (before checking for course)
    let studentName = null;
    
    // Extract student name (look for patterns like "I am", "my name is", "enroll [name]", etc.)
    // Pattern 1: "My name is Sarah" or "I am John" - extract name before "and", "mobile", "phone", or comma
    const namePrefixes = ['my name is', 'i am', 'i\'m', 'this is', 'call me'];
    for (const prefix of namePrefixes) {
      const prefixIndex = message.toLowerCase().indexOf(prefix);
      if (prefixIndex !== -1) {
        // Find the start of the name (after the prefix)
        const nameStart = prefixIndex + prefix.length;
        const nameSection = message.substring(nameStart).trim();
        // Extract name until we hit "and", "mobile", "phone", or comma
        const nameEndMatch = nameSection.match(/^([A-Za-z]+(?:\s+[A-Za-z]+)?)(?:\s+(?:and|mobile|phone)|,|$)/i);
        if (nameEndMatch && nameEndMatch[1]) {
          const nameParts = nameEndMatch[1].trim().split(/\s+/).filter(p => p.toLowerCase() !== 'and');
          if (nameParts.length > 0) {
            studentName = nameParts.join(' ');
            console.log('✅ Extracted name:', studentName);
            break;
          }
        } else {
          // Fallback: just take the first word
          const firstWord = nameSection.split(/\s+/)[0];
          if (firstWord && /^[A-Za-z]+$/.test(firstWord)) {
            studentName = firstWord;
            console.log('✅ Extracted name (fallback):', studentName);
            break;
          }
        }
      }
    }
    
    // Pattern 2: "name is [name]"
    if (!studentName) {
      const namePattern2 = /name\s+(?:is\s+)?([A-Za-z]+(?:\s+[A-Za-z]+)?)(?:\s+(?:and|mobile|phone)|,|$)/i;
      const match2 = message.match(namePattern2);
      if (match2 && match2[1]) {
        studentName = match2[1].trim();
      }
    }
    
    // Pattern 3: "enroll [name] in"
    if (!studentName) {
      const namePattern3 = /enroll\s+([A-Za-z]+(?:\s+[A-Za-z]+)?)\s+in/i;
      const match3 = message.match(namePattern3);
      if (match3 && match3[1]) {
        studentName = match3[1].trim();
      }
    }
    
    // Pattern 4: "[name] wants to enroll"
    if (!studentName) {
      const namePattern4 = /([A-Za-z]+(?:\s+[A-Za-z]+)?)\s+(?:wants?|want\s+to|would\s+like\s+to)\s+enroll/i;
      const match4 = message.match(namePattern4);
      if (match4 && match4[1]) {
        studentName = match4[1].trim();
      }
    }
    
    // Pattern 5: Name before mobile/phone
    if (!studentName) {
      const namePattern5 = /^([A-Za-z]+(?:\s+[A-Za-z]+)?)\s+(?:mobile|phone)/i;
      const match5 = message.match(namePattern5);
      if (match5 && match5[1]) {
        studentName = match5[1].trim();
      }
    }
    
    // Clean up name - remove common words that might have been captured
    if (studentName) {
      const words = studentName.split(/\s+/);
      const filteredWords = words.filter(w => {
        const wLower = w.toLowerCase();
        return !['mobile', 'phone', 'number', 'is', 'the', 'my', 'i', 'am', 'and', 'a', 'an'].includes(wLower) && w.length > 0;
      });
      if (filteredWords.length > 0) {
        studentName = filteredWords.join(' ');
      } else {
        studentName = null;
      }
    }
    
    // If no name found, try to get from conversation history
    if (!studentName && conversationHistory && conversationHistory.length > 0) {
      for (let i = conversationHistory.length - 1; i >= 0; i--) {
        const prevMsg = conversationHistory[i]?.user || '';
        const nameMatch = prevMsg.match(/(?:my name is|i am|i'm|this is|call me)\s+([a-z]+(?:\s+[a-z]+)?)/i);
        if (nameMatch && nameMatch[1]) {
          studentName = nameMatch[1].trim();
          break;
        }
      }
    }
    
    // Now check if any course name is mentioned
    let foundCourse = null;
    for (const course of allCourses) {
      const courseNameLower = course.name.toLowerCase();
      const messageLower = message.toLowerCase();
      // Check for full course name or significant part
      if (messageLower.includes(courseNameLower) || 
          messageLower.includes(course.slug.toLowerCase()) ||
          courseNameLower.includes(messageLower.trim()) && messageLower.length > 5) {
        foundCourse = course;
        break;
      }
    }
    
    // If still no name found, use a default
    if (!studentName) {
      studentName = 'Student';
    }
    
    // Extract mobile number from message
    let mobileNumber = null;
    const mobilePatterns = [
      /(?:mobile|phone|contact|number)\s*(?:is|:)?\s*(\d{10})/i,
      /(\d{10})/,
      /\+91\s*(\d{10})/,
      /(\d{3}[-.\s]?\d{3}[-.\s]?\d{4})/
    ];
    
    for (const pattern of mobilePatterns) {
      const match = message.match(pattern);
      if (match && match[1]) {
        mobileNumber = match[1].replace(/[-.\s]/g, '');
        if (mobileNumber.length === 10) {
          break;
        }
      }
    }
    
    // If no mobile found, try to get from conversation history
    if (!mobileNumber && conversationHistory && conversationHistory.length > 0) {
      for (let i = conversationHistory.length - 1; i >= 0; i--) {
        const prevMsg = conversationHistory[i]?.user || '';
        const mobileMatch = prevMsg.match(/(?:mobile|phone|contact|number)\s*(?:is|:)?\s*(\d{10})/i) || prevMsg.match(/(\d{10})/);
        if (mobileMatch && mobileMatch[1] && mobileMatch[1].length === 10) {
          mobileNumber = mobileMatch[1].replace(/[-.\s]/g, '');
          break;
        }
      }
    }
    
    // If no course found, ask user for course
    if (!foundCourse) {
      const courseList = allCourses.map(c => `• ${c.name}`).join('\n');
      if (!mobileNumber) {
        return {
          message: `I'd be happy to help you enroll! I found your name: **${studentName}**\n\nTo complete enrollment, I need:\n1. Your mobile number\n2. The course you want to enroll in\n\nPlease provide your mobile number and course name.\n\nFor example: "My mobile is 9876543210 and I want JavaScript Fundamentals"\n\nOr just say your mobile number first.`,
          type: 'text',
          needsMobile: true,
          needsCourse: true,
          studentName: studentName
        };
      } else {
        return {
          message: `Great! I have:\n• Name: **${studentName}**\n• Mobile: **${mobileNumber}**\n\nPlease tell me which course you'd like to enroll in:\n\n${courseList}\n\nJust say the course name, for example: "JavaScript Fundamentals"`,
          type: 'text',
          needsCourse: true,
          studentName: studentName,
          mobile: mobileNumber
        };
      }
    }
    
    // If course found but no mobile, ask for mobile
    if (!mobileNumber) {
      return {
        message: `Great! I found:\n• Name: **${studentName}**\n• Course: **${foundCourse.name}**\n\nTo complete enrollment, I need your mobile number.\n\nPlease provide your 10-digit mobile number.\n\nFor example: "My mobile is 9876543210" or just "9876543210"`,
        type: 'text',
        needsMobile: true,
        studentName: studentName,
        courseName: foundCourse.name,
        courseId: foundCourse._id.toString()
      };
    }
    
    // Create or find student
    let student = await Student.findOne({ 
      $or: [
        { name: { $regex: studentName, $options: 'i' } },
        { email: `${studentName.toLowerCase().replace(/\s+/g, '.')}@example.com` },
        { mobile: mobileNumber }
      ]
    });
    
    if (!student) {
      student = await Student.create({
        name: studentName,
        email: `${studentName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        mobile: mobileNumber,
        interests: [],
        level: 'Beginner'
      });
    } else {
      // Update mobile if not set
      if (!student.mobile && mobileNumber) {
        student.mobile = mobileNumber;
        await student.save();
      }
    }
    
    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      studentId: student._id,
      courseId: foundCourse._id
    });
    
    if (existingEnrollment) {
      return {
        message: `✅ You (${student.name}) are already enrolled in **${foundCourse.name}**!\n\nCourse Details:\n• Duration: ${foundCourse.duration} hours\n• Price: ₹${foundCourse.price}\n• Category: ${foundCourse.category}\n\nWould you like to enroll in another course?`,
        type: 'text'
      };
    }
    
    // Create enrollment
    const enrollment = await Enrollment.create({
      studentId: student._id,
      courseId: foundCourse._id
    });
    
    return {
      message: `🎉 **Enrollment Successful!**\n\n✅ **Student Name:** ${student.name}\n✅ **Mobile:** ${student.mobile || mobileNumber}\n✅ **Course:** ${foundCourse.name}\n✅ **Category:** ${foundCourse.category}\n✅ **Duration:** ${foundCourse.duration} hours\n✅ **Price:** ₹${foundCourse.price}\n\nYour enrollment has been confirmed! Welcome to ${foundCourse.name}! 🎓\n\nWe'll contact you at ${student.mobile || mobileNumber} for further details.`,
      type: 'text'
    };
    
  } catch (error) {
    console.error('Error in processEnrollment:', error);
    throw error;
  }
}

module.exports = { processChatMessage, getRecommendationsFromChat, processEnrollment };

