// Funky Floating Chatbot Logic with OpenRouter API

const OPENROUTER_API_KEY = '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';

async function fetchAIResponse(userMsg) {
  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: 'openai/gpt-3.5-turbo',
      messages: [
        { role: 'system', content: "You are FunkyBot, a friendly nutrition and meal planning assistant for a health app. Be concise, helpful, and a little playful." },
        { role: 'user', content: userMsg }
      ]
    })
  });
  if (!res.ok) throw new Error('API error');
  const data = await res.json();
  return data.choices[0].message.content.trim();
}

document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('funkyChatbotBtn');
  const windowDiv = document.getElementById('funkyChatbotWindow');
  const closeBtn = document.getElementById('closeFunkyChatbot');
  const form = document.getElementById('funkyChatbotForm');
  const input = document.getElementById('funkyChatbotInput');
  const messages = document.getElementById('funkyChatbotMessages');

  btn.addEventListener('click', () => {
    windowDiv.style.display = 'flex';
    input.focus();
  });
  closeBtn.addEventListener('click', () => {
    windowDiv.style.display = 'none';
  });

  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    const userMsg = input.value.trim();
    if (!userMsg) return;
    addMessage(userMsg, 'user');
    input.value = '';
    addMessage('FunkyBot is typing...', 'bot');
    messages.scrollTop = messages.scrollHeight;
    try {
      const aiReply = await fetchAIResponse(userMsg);
      messages.removeChild(messages.lastChild);
      addMessage(aiReply, 'bot');
    } catch (err) {
      messages.removeChild(messages.lastChild);
      addMessage(getFunkyBotResponse(userMsg), 'bot');
    }
  });

  function addMessage(text, who) {
    const div = document.createElement('div');
    div.className = 'funky-chatbot-msg ' + who;
    div.innerHTML = (who === 'bot' ? '🤖 ' : '🧑 ') + text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
  }

  // Fallback local response
  function getFunkyBotResponse(msg) {
    msg = msg.toLowerCase();
    if (msg.includes('hello') || msg.includes('hi')) return "Hey there! 🕺 I'm FunkyBot, your nutrition sidekick!";
    if (msg.includes('suggest') || msg.includes('what should i buy')) return "Let me check your fridge and meal plan... 🥦🍗 You should see a list of suggested groceries above!";
    if (msg.includes('bmi')) return "Your BMI is calculated automatically in the Health Assessment. Stay healthy, stay funky! 💪";
    if (msg.includes('calorie') || msg.includes('calories')) return "Your daily calorie needs are shown in your Health Summary. Need a snack suggestion? 🍌";
    if (msg.includes('recipe')) return "Try a veggie stir-fry or a protein-packed omelette! Want a full recipe?";
    if (msg.includes('thank')) return "You're welcome! Keep it groovy! ✨";
    if (msg.includes('meal plan')) return "Your meal plan is tailored to your health profile. Check the Meal Planner for details! 🍽️";
    if (msg.includes('bye')) return "See ya! Stay funky and eat well! 👋";
    // Default
    return "I'm here to help with groceries, nutrition, and meal planning! Ask me anything, or just say 'suggest' to see what you need to buy! 🛒";
  }
}); 