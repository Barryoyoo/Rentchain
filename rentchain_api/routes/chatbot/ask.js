const express = require('express');
const { db } = require('../../db');
const router = express.Router();

/**
 * Knowledge Base for RentChain Platform & Mobile App
 */
const SYSTEM_KNOWLEDGE = [
  {
    keywords: ['book', 'reserve', 'bnb', 'stay', 'short stay', 'vacation', 'nightly'],
    title: 'BnB & Short Stay Booking',
    answer: 'You can book short stays and BnBs directly on RentChain. On the mobile app or web listings, select any BnB property, choose your check-in and check-out dates, pick an available room or suite, and see live pricing calculations in KES. Once submitted, your reservation is verified and confirmed with the host.'
  },
  {
    keywords: ['rental', 'apply', 'lease', 'tenant application', 'move in', 'agreement', 'contract'],
    title: 'Rental Applications & Digital Leases',
    answer: 'RentChain provides instant digital rental applications. You can submit your National ID/Passport details, contact info, and desired move-in date directly to the property manager. Once approved, the system generates an official residential lease agreement with verified digital signatures and embedded ownership watermarks.'
  },
  {
    keywords: ['viewing', 'schedule', 'tour', 'physical viewing', 'visit', 'walkthrough'],
    title: 'Scheduling Property Viewings',
    answer: 'You can schedule both In-Person Walkthroughs and 360° Virtual Tours. Choose your preferred date and time slot (e.g. 10:00 AM, 02:00 PM, 05:00 PM) on any listing. The property manager will immediately receive your request and confirm your appointment.'
  },
  {
    keywords: ['360', 'virtual tour', 'panorama', 'video tour', '360°'],
    title: '360° Virtual Walkthroughs',
    answer: 'RentChain features interactive 360° video and panoramic tours for verified listings. You can explore living rooms, bedrooms, kitchens, and compounds remotely in HD quality with full room-to-room navigation before visiting in person.'
  },
  {
    keywords: ['mpesa', 'm-pesa', 'pay', 'payment', 'bill', 'receipt', 'paybill', 'till', 'stk'],
    title: 'M-Pesa Payments & Automated Receipts',
    answer: 'RentChain integrates automated M-Pesa collection via Paybill and STK Push. Whenever rent, service charges, or booking deposits are paid, the system automatically logs the transaction and generates a tamper-evident digital receipt with an official RentChain Kenya security watermark.'
  },
  {
    keywords: ['watermark', 'document', 'ownership', 'pdf', 'security watermark'],
    title: 'Official Document Watermarking',
    answer: 'All official documents produced by RentChain—including rent receipts, platform tax invoices, and lease agreements—are rendered with high-class forest-green branding and an embedded low-opacity security watermark to safeguard authenticity and prove digital ownership.'
  },
  {
    keywords: ['app', 'mobile app', 'ios', 'android', 'apk', 'expo', 'playstore'],
    title: 'RentChain Mobile App',
    answer: 'The RentChain Mobile App (available for Android & iOS) offers complete access to verified listings, short-stay bookings, rental applications, 360° tour viewing, tenant dashboards, automated rent payment tracking, and dark/light luxury theme customization.'
  },
  {
    keywords: ['landlord', 'agency', 'manager', 'list property', 'portal', 'dashboard', 'host'],
    title: 'Landlord & Agency Management Hub',
    answer: 'Landlords and real estate agencies receive dedicated management dashboards and custom-branded web portals. Features include multi-unit tracking, tenant screening scores, SMS billing reminders, maintenance management, and automated accounting.'
  },
  {
    keywords: ['broker', 'middlemen', 'commission', 'fees', 'free listing'],
    title: 'Zero Broker Fees Policy',
    answer: 'RentChain operates with 0 broker fees on direct listings. Tenants connect directly with verified property managers, landlords, and vetted hosts without extortionate agent fees or middlemen.'
  },
  {
    keywords: ['screening', 'tenant score', 'credit', 'background check'],
    title: 'Tenant Screening & Verification',
    answer: 'RentChain includes an automated tenant screening engine that evaluates payment history, document authenticity, and tenancy reliability to provide property managers with a clear Tenant Screening Score.'
  },
  {
    keywords: ['security', 'title deed', 'land registry', 'verified space', 'scam'],
    title: 'Land Registry & Ownership Verification',
    answer: 'Properties listed on RentChain undergo title deed and Land Registry verification (LR numbers), ensuring that tenants and buyers deal exclusively with legitimate, verified property owners.'
  },
  {
    keywords: ['submeter', 'water', 'electricity', 'utility', 'meter'],
    title: 'Utility Submeter Invoicing',
    answer: 'RentChain includes a submeter tracker for water and electricity readings, automatically calculating utility consumption and adding accurate submeter charges to monthly tenant invoices.'
  }
];

/**
 * Check for conversational greetings / casual phrases
 */
function handleConversationalQuery(normalized) {
  // 1. Gratitude / Thanks
  if (/\b(thank you|thanks|asante|thank u|thx|cheers|appreciation|great|awesome|perfect|nice)\b/i.test(normalized)) {
    return {
      isSystem: true,
      text: "You're very welcome! 😊 Feel free to ask whenever you need help with verified properties, digital leases, BnB bookings, or M-Pesa payments on RentChain. Have a wonderful day!"
    };
  }

  // 2. How are you / Wellness check
  if (/\b(how are you|how do you do|how is it going|how are things|whats up|what's up|how r u|vipi|habari yako)\b/i.test(normalized)) {
    return {
      isSystem: true,
      text: "I'm doing great and ready to assist you! 😊 How are you doing today? Let me know if you have any questions about available properties, BnB stays, or rent management on RentChain."
    };
  }

  // 3. Goodbye
  if (/\b(bye|goodbye|cya|see you|later|kwaheri|have a good day|goodnight|night)\b/i.test(normalized)) {
    return {
      isSystem: true,
      text: "Goodbye! 👋 Have a fantastic day ahead. Feel free to chat with me anytime you visit RentChain!"
    };
  }

  // 4. Greetings
  if (/\b(hi|hello|hey|greetings|good morning|good afternoon|good evening|good day|mambo|sasa|habari|jambo|yo)\b/i.test(normalized)) {
    return {
      isSystem: true,
      text: "Hello! 👋 Welcome to RentChain Kenya. How can I help you today? You can ask me about verified property listings, short-stay BnB bookings, digital lease agreements, automated M-Pesa rent payments, 360° virtual walkthroughs, or any property management questions!"
    };
  }

  // 5. Identity / Capabilities
  if (/\b(who are you|what are you|who made you|your name|what can you do)\b/i.test(normalized)) {
    return {
      isSystem: true,
      text: "I am the RentChain AI Intelligence Assistant! 🏠 I help tenants, hosts, landlords, and real estate agents with verified property discovery, BnB bookings, digital lease agreements, automated M-Pesa payments, 360° virtual tours, and property management tools."
    };
  }

  return null;
}

/**
 * System Knowledge Base Matcher
 */
function findSystemAnswer(query) {
  const normalized = query.toLowerCase().trim();
  let bestMatch = null;
  let highestScore = 0;

  for (const item of SYSTEM_KNOWLEDGE) {
    let score = 0;
    for (const kw of item.keywords) {
      if (normalized.includes(kw)) {
        score += kw.length;
      }
    }
    if (score > highestScore) {
      highestScore = score;
      bestMatch = item;
    }
  }

  return highestScore >= 3 ? bestMatch : null;
}

function generateGeneralAnswer(query) {
  const normalized = query.toLowerCase().trim();

  // Contact / Support
  if (normalized.includes('contact') || normalized.includes('support') || normalized.includes('phone') || normalized.includes('email') || normalized.includes('office')) {
    return {
      isSystem: true,
      text: "You can reach RentChain Customer Care at support@rentchain.co.ke or call +254 791 087 502. Our offices are located in Nairobi, Kenya, operating Monday to Saturday, 8:00 AM - 6:00 PM."
    };
  }

  // Real estate market in Kenya
  if (normalized.includes('nairobi') || normalized.includes('kilimani') || normalized.includes('westlands') || normalized.includes('mombasa') || normalized.includes('kenya real estate')) {
    return {
      isSystem: false,
      text: "Kenya's real estate market offers vibrant residential and commercial opportunities, with high-demand hubs in Kilimani, Westlands, Kileleshwa, Karen, and coastal destinations like Diani and Nyali. Rental yields typically range between 6% to 9% for standard rentals and up to 12-16% for furnished short-stay BnBs.\n\n💡 Would you like to explore available verified listings or learn how to list properties on RentChain?"
    };
  }

  // Law / Tenancy Rights
  if (normalized.includes('tenant rights') || normalized.includes('eviction') || normalized.includes('rent restriction') || normalized.includes('landlord rights')) {
    return {
      isSystem: false,
      text: "In Kenya, tenancy relationships are governed by the Landlord and Tenant Act and the registered Lease Agreement. Key rights include standard notice periods (typically 1 to 3 months), receipt issuance for all payments, peaceful enjoyment of the premise, and refundable security deposits subject to inspection.\n\n💡 RentChain automatically generates compliant residential lease agreements with ownership watermarks for all registered tenants."
    };
  }

  // Helpful fallback for any other question
  return {
    isSystem: false,
    text: `Regarding your inquiry: "${query}"\n\nI am here to assist with information regarding property management, rental listings, digital leases, and platform services. Feel free to ask more specific questions!\n\n💡 You can also ask me about how M-Pesa payments work, scheduling 360° virtual tours, or listing your property on RentChain.`
  };
}

router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ detail: 'Question is required' });
    }

    const trimmed = question.trim();
    const normalized = trimmed.toLowerCase();

    // 1. First check for conversational greetings & casual interaction
    const chatMatch = handleConversationalQuery(normalized);
    if (chatMatch) {
      return res.json({
        answer: chatMatch.text,
        isSystemRelated: chatMatch.isSystem,
        suggestions: [
          'How do I book a BnB stay?',
          'How does the 360° walkthrough work?',
          'How are lease watermarks generated?',
          'How does M-Pesa rent collection work?'
        ]
      });
    }

    // 2. Check system knowledge base
    const systemMatch = findSystemAnswer(trimmed);
    if (systemMatch) {
      return res.json({
        answer: systemMatch.answer,
        title: systemMatch.title,
        isSystemRelated: true,
        suggestions: [
          'How do I book a BnB stay?',
          'How does the 360° walkthrough work?',
          'How are lease watermarks generated?',
          'How does M-Pesa rent collection work?'
        ]
      });
    }

    // 3. General Answer
    const gen = generateGeneralAnswer(trimmed);
    return res.json({
      answer: gen.text,
      isSystemRelated: gen.isSystem,
      suggestions: [
        'How do I use the RentChain Mobile App?',
        'How do I schedule a property viewing?',
        'How do I apply for a residential lease?',
        'What are the fees on RentChain?'
      ]
    });
  } catch (err) {
    res.status(500).json({ detail: err.message });
  }
});

module.exports = router;
