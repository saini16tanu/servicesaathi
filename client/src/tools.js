// When Gemini asks to run a tool, we call our own Express server here.
// The server talks to MongoDB and sends back the result.

export async function runTool(name, args = {}) {
  try {
    if (name === 'check_available_slots') {
      const res = await fetch(`/api/slots?date=${encodeURIComponent(args.date || '')}`);
      return await res.json();
    }

    if (name === 'book_appointment') {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(args),
      });
      return await res.json();
    }

    return { error: `Unknown tool: ${name}` };
  } catch (err) {
    // Server not reachable, etc. Gemini will tell the customer something went wrong.
    return { error: 'Could not reach the booking server: ' + err.message };
  }
}
