const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase Admin client to bypass RLS for credit updates
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const token = req.headers.authorization?.split('Bearer ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized: No token provided' });

  try {
    // 1. Verify user token
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Unauthorized: Invalid token' });

    // 2. Check credits and pro status
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('credits, is_pro')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) return res.status(500).json({ error: 'Profile not found' });
    if (profile.credits <= 0 && !profile.is_pro) {
      return res.status(403).json({ error: 'Insufficient credits. Please upgrade to Pro.' });
    }

    const { tone, subject, prompt, signature } = req.body;
    let finalPrompt = `Write a professional email.\nTone: ${tone || 'neutral'}\nSubject: ${subject || 'Not specified'}\nContext/Instructions: ${prompt}`;
    if (signature) {
      finalPrompt += `\n\nEnsure this signature block is added at the exact end of the email:\n${signature}`;
    }

    // 3. Call Mistral API
    const mistralRes = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.MISTRAL_API_KEY}`
      },
      body: JSON.stringify({
        model: 'mistral-small-latest',
        messages: [{ role: 'user', content: finalPrompt }],
        temperature: 0.7,
        max_tokens: 500
      })
    });

    if (!mistralRes.ok) {
      const errorData = await mistralRes.text();
      return res.status(502).json({ error: 'Mistral API Error', details: errorData });
    }

    const mistralData = await mistralRes.json();
    const generatedText = mistralData.choices[0].message.content.trim();

    // 4. Deduct credit (if not pro)
    let newCredits = profile.credits;
    if (!profile.is_pro) {
      newCredits -= 1;
      await supabaseAdmin
        .from('profiles')
        .update({ credits: newCredits })
        .eq('id', user.id);
    }

    // 5. Save to history
    await supabaseAdmin
      .from('generations')
      .insert([
        { user_id: user.id, subject: subject, prompt: prompt, generated_text: generatedText }
      ]);

    // 6. Return response
    return res.status(200).json({ 
      text: generatedText,
      credits: newCredits,
      is_pro: profile.is_pro
    });

  } catch (error) {
    console.error('API Error:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
}
