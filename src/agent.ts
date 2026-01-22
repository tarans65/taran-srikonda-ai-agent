import { Agent } from "agents";

export class MyAIAgent extends Agent {
  async onStart() {
    console.log("Agent started!");
  }

  async onMessage(message: string) {
    try {
      const response = await this.env.AI.run(
        "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        {
          messages: [
            {
              role: "system",
              content: "You are a helpful AI assistant.",
            },
            {
              role: "user",
              content: message,
            },
          ],
        }
      );

      // Return the AI response
      if (response.response) {
        return response.response;
      } else if (typeof response === 'string') {
        return response;
      } else {
        return JSON.stringify(response);
      }
    } catch (error) {
      console.error("AI Error:", error);
      return "Sorry, I encountered an error: " + String(error);
    }
  }

  async fetch(request: Request) {
    const url = new URL(request.url);

    // Handle WebSocket upgrade
    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      await this.acceptWebSocket(pair[1]);
      return new Response(null, { status: 101, webSocket: pair[0] });
    }

    // Handle POST requests with messages
    if (request.method === "POST" && url.pathname === "/message") {
      const { message } = await request.json();
      const response = await this.onMessage(message);
      return Response.json({ response });
    }

    // Serve a simple chat interface
    return new Response(this.getHTML(), {
      headers: { "Content-Type": "text/html" },
    });
  }

  getHTML() {
    return `
<!DOCTYPE html>
<html>
<head>
  <title>AI Chat Agent</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 50px auto; padding: 20px; }
    #chat { border: 1px solid #ccc; height: 400px; overflow-y: auto; padding: 10px; margin-bottom: 10px; }
    .message { margin: 10px 0; padding: 10px; border-radius: 5px; }
    .user { background: #e3f2fd; text-align: right; }
    .assistant { background: #f5f5f5; }
    #input { width: calc(100% - 100px); padding: 10px; }
    #send { padding: 10px 20px; }
  </style>
</head>
<body>
  <h1>Taran Srikonda AI Chat Agent (Llama 3.3)</h1>
  <div id="chat"></div>
  <input type="text" id="input" placeholder="Type your message...">
  <button id="send">Send</button>

  <script>
    const chat = document.getElementById('chat');
    const input = document.getElementById('input');
    const send = document.getElementById('send');

    async function sendMessage() {
      const message = input.value.trim();
      if (!message) return;

      chat.innerHTML += \`<div class="message user"><strong>You:</strong> \${message}</div>\`;
      input.value = '';

      try {
        const response = await fetch('/message', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message })
        });

        const data = await response.json();
        
        chat.innerHTML += \`<div class="message assistant"><strong>AI:</strong> \${data.response}</div>\`;
        chat.scrollTop = chat.scrollHeight;
      } catch (error) {
        chat.innerHTML += \`<div class="message assistant"><strong>Error:</strong> \${error.message}</div>\`;
      }
    }

    send.addEventListener('click', sendMessage);
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendMessage();
    });
  </script>
</body>
</html>
    `;
  }
}
