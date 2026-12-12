const express = require('express');
const { db } = require('../../db');
const { costController } = require('../../utils/costController');
const router = express.Router();

/**
 * Live Property Search Helper
 * Queries MongoDB for active listings matching location, property type, or price
 */
async function searchLiveProperties(query) {
  try {
    if (!db) return [];
    const qLower = query.toLowerCase();
    const filter = { status: { $ne: 'archived' } };

    // Common Kenyan Locations
    const locations = [
      'kilimani', 'westlands', 'kileleshwa', 'karen', 'lavington', 
      'ruaka', 'roysambu', 'south b', 'south c', 'kasarani', 
      'ngong', 'langata', 'parklands', 'mombasa', 'diani', 'kisumu', 'nakuru'
    ];
    const matchedLoc = locations.find(loc => qLower.includes(loc));
    if (matchedLoc) {
      filter.$or = [
        { location: { $regex: matchedLoc, $options: 'i' } },
        { address: { $regex: matchedLoc, $options: 'i' } },
        { title: { $regex: matchedLoc, $options: 'i' } }
      ];
    }

    if (qLower.includes('bnb') || qLower.includes('short stay')) {
      filter.type = 'bnb';
    } else if (qLower.includes('commercial')) {
      filter.type = 'commercial';
    }

    const properties = await db.collection('properties')
      .find(filter)
      .limit(3)
      .toArray();

    return properties;
  } catch (err) {
    console.error('Error querying live properties:', err.message);
    return [];
  }
}

/**
 * Call Gemini API if GEMINI_API_KEY is available
 */
async function askGemini(question) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are Tenna AI, an intelligent, helpful, and friendly virtual assistant for Tenna Kenya (a trusted real estate, digital leasing, BnB, and property management platform in Kenya).
Answer the user's question clearly, politely, and thoroughly.
You can answer ANY question the user asks on any subject (real estate, finding a house, M-Pesa, general knowledge, technology, life in Kenya, science, math, advice, etc.).
Keep formatting clean and easy to read.

User Question: "${question}"`
                }
              ]
            }
          ]
        })
      }
    );
    clearTimeout(timeout);

    if (!response.ok) return null;
    const data = await response.json();
    const candidate = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return candidate ? candidate.trim() : null;
  } catch (err) {
    console.error('Gemini API call failed:', err.message);
    return null;
  }
}

/**
 * Call OpenAI API if OPENAI_API_KEY is available
 */
async function askOpenAI(question) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: 'You are Tenna AI, an intelligent, helpful, and friendly assistant for Tenna Kenya. Answer any question asked by the user clearly, politely, and thoroughly with good formatting.'
          },
          { role: 'user', content: question }
        ],
        temperature: 0.7
      })
    });
    clearTimeout(timeout);

    if (!response.ok) return null;
    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.error('OpenAI API call failed:', err.message);
    return null;
  }
}

/**
 * Call Free AI API with short timeout
 */
async function askPollinationsAI(question) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);

    const encoded = encodeURIComponent(question);
    const response = await fetch(`https://text.pollinations.ai/${encoded}?model=openai`, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timeout);

    if (!response.ok) return null;
    const text = await response.text();
    if (text && text.trim().length > 10 && !text.includes('Too Many Requests')) {
      return text.trim();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Built-In Knowledge Base & Specific Tenna Domain Handlers
 */
async function getSmartDomainResponse(query) {
  const q = query.trim();
  const lower = q.toLowerCase();

  // 1. House Hunting / Finding a House / Renting
  if (
    lower.includes('find a house') || 
    lower.includes('find house') || 
    lower.includes('look for a house') || 
    lower.includes('how do i find') || 
    lower.includes('how to find') || 
    lower.includes('how to rent') || 
    lower.includes('house hunting') || 
    lower.includes('search for a house') ||
    lower.includes('get an apartment') ||
    lower.includes('rent a house') ||
    lower.includes('looking for a house') ||
    lower.includes('looking for a home') ||
    lower.includes('find an apartment')
  ) {
    const liveProps = await searchLiveProperties(lower);
    let extra = '';
    if (liveProps.length > 0) {
      extra = '\n\n🏘️ Verified Listings Currently Available on Tenna:\n' +
        liveProps.map(p => `• ${p.title} in ${p.location || 'Nairobi'} — KES ${Number(p.price || 0).toLocaleString()}/month`).join('\n') +
        '\n\n👉 Head over to our "Properties" page or the Tenna Mobile App to schedule a viewing or view the 360° virtual tour!';
    }

    return {
      answer: `Here is the step-by-step guide on how to find and secure a house on Tenna:

1. Browse Verified Listings:
   Go to our "Properties" tab (or open the Tenna mobile app). Filter by location (e.g. Kilimani, Westlands, Kileleshwa, Ruaka), price range in KES, and property type (Apartment, Mansion, Townhouse, or BnB).

2. Experience 360° Virtual Tours:
   Before spending time or money traveling across town, click "360° Tour" on any listing to inspect every room, finishes, and compound in immersive HD quality.

3. Schedule an In-Person Walkthrough:
   Choose an available date and time slot (e.g. 10:00 AM, 02:00 PM) directly on the property page. The verified property manager or landlord will receive and confirm your viewing.

4. Submit a Digital Lease Application:
   Once you're satisfied with a unit, tap "Apply for Lease". Fill in your move-in date and details directly without paying any middleman/broker fees.

5. Sign Digital Lease & Pay via M-Pesa:
   Sign your digital tenancy agreement with embedded ownership watermarks, and pay your refundable deposit and rent securely via M-Pesa STK Push with automated, tamper-evident receipts.${extra}`,
      suggestions: [
        'Show me houses in Kilimani',
        'How does M-Pesa rent payment work?',
        'How do 360° virtual tours work?',
        'What are the deposit refund rules?'
      ]
    };
  }

  // 2. Location-specific searches
  const kenyaLocs = ['kilimani', 'westlands', 'kileleshwa', 'karen', 'lavington', 'ruaka', 'roysambu', 'mombasa', 'diani', 'kisumu', 'nakuru', 'langata', 'kasarani', 'south b', 'south c'];
  const matchedLoc = kenyaLocs.find(l => lower.includes(l));
  if (matchedLoc) {
    const liveProps = await searchLiveProperties(matchedLoc);
    const locCap = matchedLoc.charAt(0).toUpperCase() + matchedLoc.slice(1);
    let answer = `Real Estate in ${locCap}:\n\n${locCap} is one of Kenya's prime residential and business locations, known for accessibility, amenities, shopping centers, and vibrant communities.`;

    if (liveProps.length > 0) {
      answer += '\n\n🏠 Current Verified Spaces on Tenna:\n' +
        liveProps.map(p => `• ${p.title} (${p.type || 'Rental'}) — KES ${Number(p.price || 0).toLocaleString()}/month`).join('\n') +
        '\n\nYou can click on any listing in our "Properties" page to schedule an in-person viewing or take a 360° virtual walkthrough!';
    } else {
      answer += '\n\nWe regularly onboard verified apartments and homes in this area. Visit our "Properties" page to filter listings by price and amenities, or download the Tenna Mobile App for instant notifications on new openings!';
    }

    return {
      answer,
      suggestions: [
        'How do I schedule a viewing?',
        'How do I apply for a lease?',
        'What are the deposit rules?',
        'Contact Tenna Support'
      ]
    };
  }

  // 3. BnB & Short-stay Booking
  if (lower.includes('bnb') || lower.includes('short stay') || lower.includes('vacation') || lower.includes('book a room')) {
    return {
      answer: `How to Book a Short-Stay or BnB on Tenna:

1. Navigate to "Properties" and click the "Short Stay & BnB" tab (or filter by BnB in the mobile app).
2. Choose your preferred accommodation, select your Check-in and Check-out dates, and tap "Check Availability".
3. Select your suite or room number. The system will automatically calculate your total stay nights and pricing in KES.
4. Fill in your contact info and confirm your reservation via M-Pesa STK Push.
5. You'll instantly receive host check-in details, house rules, and an official digital booking receipt!`,
      suggestions: [
        'What is the cancellation policy for BnBs?',
        'How do I pay with M-Pesa?',
        'Explore BnB listings now',
        'How do I host my BnB on Tenna?'
      ]
    };
  }

  // 4. M-Pesa Payments & Security
  if (lower.includes('mpesa') || lower.includes('m-pesa') || lower.includes('pay') || lower.includes('stk') || lower.includes('payment') || lower.includes('paybill')) {
    return {
      answer: `How Rent & Payments Work on Tenna:

• Instant STK Push: When paying rent, a booking deposit, or service charges, enter your Safaricom phone number to trigger an official M-Pesa prompt directly on your phone.
• Official Watermarked Receipts: Once payment clears, Tenna instantly issues a branded, tamper-evident PDF receipt featuring our digital ownership security watermark.
• Zero Hidden Broker Fees: You transact directly with verified properties and property managers. No extortionate middleman charges.
• Escrow Protection: Move-in deposits and short-stay reservation fees are safely held and reconciled until key handover is verified.`,
      suggestions: [
        'How do I find a house?',
        'What is the deposit refund policy?',
        'How do automated receipts work?',
        'Contact Customer Support'
      ]
    };
  }

  // 5. Tenancy Law, Eviction & Security Deposits
  if (lower.includes('deposit') || lower.includes('refund') || lower.includes('evict') || lower.includes('notice') || lower.includes('law') || lower.includes('rights') || lower.includes('lock out') || lower.includes('increase rent')) {
    return {
      answer: `Tenant Rights & Security Deposit Rules in Kenya:

• Security Deposits: Standard practice is 1 to 2 months' rent as a refundable security deposit. Under Tenna's policy, deposits must be processed and returned within 14 business days after move-out inspection, minus verified utility arrears or repairs.
• Rent Increases: A landlord cannot arbitrarily increase rent mid-lease. Standard leases require at least 30 to 90 days' advance written notice, and increases should be reasonable and documented.
• Digital Inspection Checklist: Tenna provides a signed move-in condition checklist with timestamped photos to ensure fair dispute resolution at checkout.
• Eviction & Notice Laws: Under Kenyan law and standard tenancy guidelines, landlords must provide adequate formal written notice (typically 30 to 90 days as stipulated in your lease). Arbitrary evictions, lock-outs, or utility disconnections without a Rent Restriction Tribunal or court order are strictly unlawful.`,
      suggestions: [
        'Read our Refund Policy',
        'How to apply for a digital lease',
        'Contact Legal & Dispute Support',
        'How do I find a house?'
      ]
    };
  }

  // 6. Moving House / Relocation Guide
  if (lower.includes('move house') || lower.includes('moving') || lower.includes('relocat')) {
    return {
      answer: `Practical Checklist for Moving House in Kenya:

1. 1 Month Before: Give formal written notice to your current landlord to ensure your security deposit refund is initiated smoothly.
2. 2 Weeks Before: Sort through your belongings and discard or donate items you no longer use.
3. 1 Week Before: Book a verified moving truck or relocation company (e.g., Nellions, Cube Movers, or local vetted pickups). Check road and gate access at your new compound.
4. Move-in Day:
   • Complete the digital move-in checklist on Tenna with photos of meter readings (KPLC tokens & water meters).
   • Test all fixtures, taps, and sockets before signing off.
   • Introduce yourself to the estate security / caretaker and obtain gate pass codes.`,
      suggestions: [
        'How do I find a house?',
        'What are the deposit refund rules?',
        'How do water and power tokens work?'
      ]
    };
  }

  // 7. Landlords & Property Managers (Listing a house)
  if (lower.includes('landlord') || lower.includes('list') || lower.includes('agent') || lower.includes('agency') || lower.includes('manage property') || lower.includes('onboard')) {
    return {
      answer: `Listing & Managing Properties on Tenna:

• For Landlords & Agents: Easily onboard your residential or commercial units, upload 360° tours, and connect with vetted prospective tenants across Kenya.
• Automated Operations: Track occupied units, view tenant screening scores, automate M-Pesa reconciliation, and dispatch SMS rent reminders automatically.
• Custom Agency Portals: Real estate agencies receive a custom subdomain (e.g. youragency.tenna.co.ke) with digital lease agreements and maintenance dispatch tracking.
• Get Started: Click "List Property / Agency" in the top navigation bar or visit our Get Started page to create your account!`,
      suggestions: [
        'Create Landlord Account',
        'What is the Tenant Screening Score?',
        'How do digital leases work?',
        'Contact Tenna Sales'
      ]
    };
  }

  // 8. Small Talk & Greetings
  if (/^(hi|hello|hey|sasa|mambo|habari|jambo|yo|good morning|good afternoon|good evening)\b/i.test(lower)) {
    return {
      answer: `Hello! 👋 Welcome to Tenna Kenya. 

I am here to help you with:
• Finding and renting verified houses and apartments in Kenya
• Booking furnished short stays and BnBs
• M-Pesa payments, escrow protection, and deposit returns
• Tenancy laws, digital leases, and 360° virtual tours
• Any general questions, calculations, recipes, or everyday inquiries!

How can I assist you right now?`,
      suggestions: [
        'How do I find a house?',
        'Show me houses in Kilimani',
        'How do I book a BnB stay?',
        'How do I list my property?'
      ]
    };
  }

  // 9. Thank you / Gratitude
  if (/\b(thank you|thanks|asante|thx|cheers|great job|perfect)\b/i.test(lower)) {
    return {
      answer: `You're very welcome! 😊 Glad I could help. If there's anything else you'd like to know about properties, living in Kenya, or using Tenna, feel free to ask anytime!`,
      suggestions: [
        'How do I find a house?',
        'Explore BnB stays',
        'Contact Support'
      ]
    };
  }

  // 10. Contact & Support
  if (lower.includes('contact') || lower.includes('support') || lower.includes('phone') || lower.includes('email') || lower.includes('office') || lower.includes('help')) {
    return {
      answer: `Tenna Kenya Customer Support:

• Email: support@tenna.co.ke
• Phone / WhatsApp: +254 791 087 502
• Dispute & Escrow Desk: refunds@tenna.co.ke
• Head Office: Westlands, Nairobi, Kenya
• Operating Hours: Monday to Saturday, 8:00 AM – 6:00 PM EAT

Feel free to reach out anytime and our team will be delighted to assist you!`,
      suggestions: [
        'How do I find a house?',
        'Help Center',
        'Terms of Service',
        'Refund Policy'
      ]
    };
  }

  return null;
}

/**
 * Fallback General Knowledge Engine for when AI API is unavailable
 */
function getLocalGeneralAnswer(query) {
  const q = query.trim();
  const lower = q.toLowerCase();

  // Basic math expressions: e.g. "what is 2 + 2", "15 * 4", "50 * 4"
  const mathMatch = lower.match(/(?:what is|calculate|solve)?\s*(\d+(?:\.\d+)?)\s*([\+\-\*\/])\s*(\d+(?:\.\d+)?)/);
  if (mathMatch) {
    const a = parseFloat(mathMatch[1]);
    const op = mathMatch[2];
    const b = parseFloat(mathMatch[3]);
    let res = 0;
    if (op === '+') res = a + b;
    else if (op === '-') res = a - b;
    else if (op === '*') res = a * b;
    else if (op === '/') res = b !== 0 ? (a / b) : 'undefined (cannot divide by zero)';
    return `${a} ${op} ${b} = ${res}`;
  }

  // Cooking: Pilau recipe
  if (lower.includes('pilau')) {
    return `Authentic Kenyan Beef Pilau Recipe:

Ingredients:
• 2 cups Basmati rice (soaked for 20 mins)
• 500g beef (cubed & boiled with ginger, garlic, and salt)
• 2 large red onions (finely sliced)
• 2 tablespoons whole pilau masala (cumin seeds, cardamom, cinnamon, black peppercorns, cloves - lightly crushed)
• 1 tablespoon minced ginger & garlic paste
• 3 tablespoons cooking oil
• 4 cups warm meat broth or water
• Salt to taste

Steps:
1. In a heavy sufuria, heat oil and fry sliced onions until deep golden brown (this gives pilau its signature rich brown color).
2. Add ginger, garlic, and crushed pilau masala spices; stir for 1 minute until fragrant.
3. Add the pre-boiled beef and brown it for 3-5 minutes with the spiced onions.
4. Pour in 4 cups of hot beef broth, bring to a rolling boil, and season with salt.
5. Add drained Basmati rice, stir once, cover tightly, and simmer on low heat for 15-20 minutes until water is absorbed and rice is fluffy.
6. Serve hot with fresh kachumbari and a slice of ripe banana!`;
  }

  // Cooking: Ugali
  if (lower.includes('ugali')) {
    return `How to Cook Perfect Kenyan Ugali:

Ingredients:
• 2 cups maize flour (unga wa unga)
• 4 cups water

Steps:
1. Bring water to a rolling boil in a clean sufuria.
2. Slowly sprinkle about 1 cup of maize flour into the boiling water while stirring with a wooden cooking stick (mwiko) to prevent lumps.
3. Continue adding flour gradually while pressing and turning the mixture against the sides of the pot to smoothen it.
4. Once the mixture firms up into a cohesive dough, gather it into the center, cover, and let it steam on low heat for 4-5 minutes.
5. Turn it over once more to ensure it is thoroughly cooked, shape into a neat mound, and tip onto a serving plate.
6. Best enjoyed hot with Sukuma Wiki, Spinach, and Nyama Choma or Beef Stew!`;
  }

  // Cooking: Chapati
  if (lower.includes('chapati')) {
    return `How to Make Soft Layered Kenyan Chapatis:

Ingredients:
• 3 cups all-purpose wheat flour
• 1 teaspoon salt & 1 teaspoon sugar
• Warm water & vegetable oil

Steps:
1. Mix flour, salt, and sugar in a bowl. Add warm water gradually and knead into a soft, elastic dough (knead for 8-10 mins). Add 1 tbsp oil at the end to coat. Cover and rest for 30 minutes.
2. Divide into balls, roll each into a circle, brush with oil, roll up into a coil, and rest for 10 minutes.
3. Roll each coiled ball out gently into a flat circle.
4. Cook on a hot pan: dry fry both sides first, then brush with oil and fry until golden brown spots appear.
5. Keep covered in an insulated hotpot or wrap in a clean kitchen towel to keep them soft and flaky!`;
  }

  // Utilities: Tokens / Kenya Power
  if (lower.includes('token') || lower.includes('kplc') || lower.includes('power bill')) {
    return `How to Buy KPLC Prepaid Tokens via M-Pesa:

1. Go to M-Pesa -> Lipa na M-Pesa -> Paybill.
2. Enter Business Number: 888880 (for Prepaid Tokens).
3. Account Number: Enter your 11-digit KPLC Meter Number.
4. Enter Amount in KES and your M-Pesa PIN.
5. You will receive an SMS with a 20-digit Token number. Type this token into your CIU keypad at home and press Enter.`;
  }

  // Utilities: Water Bill
  if (lower.includes('water bill') || lower.includes('nairobi water')) {
    return `Paying Water Bills in Nairobi (NCWSC):

1. Go to Lipa na M-Pesa -> Paybill.
2. Enter Business Number: 444400.
3. Account Number: Enter your NCWSC Water Account Number.
4. Enter the amount and your PIN to confirm payment. An instant confirmation SMS will be sent.`;
  }

  // Kenya general facts
  if (lower.includes('capital of kenya') || lower.includes('kenya capital')) {
    return 'The capital of Kenya is Nairobi, known as "The Green City in the Sun".';
  }
  if (lower.includes('currency of kenya') || lower.includes('kenyan currency') || lower.includes('money in kenya')) {
    return 'The official currency of Kenya is the Kenyan Shilling (KES or KSh).';
  }
  if (lower.includes('president of kenya')) {
    return 'The President of the Republic of Kenya is H.E. William Samoei Ruto.';
  }

  // Weather / Climate
  if (lower.includes('weather') || lower.includes('climate')) {
    return `Nairobi and Kenya Climate Overview:

• Nairobi enjoys a moderate subtropical highland climate due to its altitude (1,795m / 5,889ft).
• Warmest months: January to March (average 25°C to 28°C).
• Coolest months: June to August (average 16°C to 22°C, cool mornings and evenings).
• Rainy seasons: Long rains in April–May; short rains in November–December.`;
  }

  // Broad conversational response
  return `Thank you for your question: "${q}"

Tenna AI is here to provide helpful answers, clear guides, and practical insights.

• Real Estate & Homes: Finding houses, 360° virtual tours, scheduling viewings, tenant rights, and M-Pesa rent payments.
• Daily Life & Services in Kenya: Utilities (KPLC tokens, water bills), transport, moving logistics, recipes, and neighborhood guides.
• General Knowledge & Advice: Calculations, general questions, and technical topics.

Feel free to ask more specific questions or let me know what you would like to explore next!`;
}

/**
 * POST /api/chatbot/ask
 * Intelligent Question-Answering Endpoint
 */
router.post('/ask', async (req, res) => {
  try {
    const { question } = req.body;
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ detail: 'Please provide a valid question.' });
    }

    const trimmedQuestion = question.trim();

    // 1. Check for specific Tenna domain intent first (house hunting, bookings, payments, locations, moving)
    const domainMatch = await getSmartDomainResponse(trimmedQuestion);
    if (domainMatch) {
      return res.json({
        answer: domainMatch.answer,
        isSystemRelated: true,
        suggestions: domainMatch.suggestions || [
          'How do I find a house?',
          'How do I book a BnB stay?',
          'How do M-Pesa payments work?',
          'What are the deposit refund rules?'
        ]
      });
    }

    // 2. Try external AI if cost limit is not exceeded and API keys are available
    const canSpend = await costController.checkCanSpend('openai', 0.002);
    if (canSpend && process.env.GEMINI_API_KEY) {
      const geminiAnswer = await askGemini(trimmedQuestion);
      if (geminiAnswer) {
        costController.recordSpend('openai', 0.001, { ip: req.ip, model: 'gemini' }).catch(() => {});
        return res.json({
          answer: geminiAnswer,
          isSystemRelated: false,
          suggestions: [
            'How do I find a house?',
            'How do I book a BnB stay?',
            'How do M-Pesa payments work?',
            'Contact Tenna Support'
          ]
        });
      }
    }

    if (canSpend && process.env.OPENAI_API_KEY) {
      const openAiAnswer = await askOpenAI(trimmedQuestion);
      if (openAiAnswer) {
        costController.recordSpend('openai', 0.002, { ip: req.ip, model: 'openai' }).catch(() => {});
        return res.json({
          answer: openAiAnswer,
          isSystemRelated: false,
          suggestions: [
            'How do I find a house?',
            'How do I book a BnB stay?',
            'How do M-Pesa payments work?',
            'Contact Tenna Support'
          ]
        });
      }
    }

    // 3. Try Pollinations Free AI endpoint for general open-ended questions (quick 3.5s timeout)
    const freeAiAnswer = await askPollinationsAI(trimmedQuestion);
    if (freeAiAnswer) {
      return res.json({
        answer: freeAiAnswer,
        isSystemRelated: false,
        suggestions: [
          'How do I find a house on Tenna?',
          'How do I book a BnB stay?',
          'How does M-Pesa rent payment work?',
          'What are the deposit refund rules?'
        ]
      });
    }

    // 4. Local conversational reasoning fallback
    const localAnswer = getLocalGeneralAnswer(trimmedQuestion);
    return res.json({
      answer: localAnswer,
      isSystemRelated: false,
      suggestions: [
        'How do I find a house?',
        'How do I book a BnB stay?',
        'How do M-Pesa payments work?',
        'Contact Tenna Support'
      ]
    });
  } catch (err) {
    console.error('Chatbot error:', err);
    res.status(500).json({ 
      detail: 'I encountered an issue processing your request. Please try again.',
      error: err.message 
    });
  }
});

module.exports = router;
