(() => {
  const form = document.querySelector('form')
  const button = form.querySelector('button')
  const status = form.querySelector('output')
  const challenge = document.querySelector('#challenge')
  const unavailable = 'Verification unavailable. Reload the page or contact me on LinkedIn.'
  const script = document.createElement('script')
  let widget, sending = false
  const pause = message => {
    button.disabled = true
    status.textContent = message
  }
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (sending || button.disabled) return
    const data = new FormData(form)
    if (!data.get('cf-turnstile-response')) return pause(unavailable)
    if (data.get('message').trim().length < 10) {
      status.textContent = 'Please write at least 10 characters.'
      return
    }
    sending = true
    pause('Sending…')
    try {
      const result = await fetch(form.action, {
        method: 'POST', body: new URLSearchParams(data),
        credentials: 'omit', signal: AbortSignal.timeout(20000)
      })
      if (result.status === 429) {
        status.textContent = 'Please wait a minute before trying again.'
      } else if (result.ok && await result.text() === 'accepted') {
        form.reset()
        status.textContent = 'Thanks. Your message was accepted for delivery.'
      } else {
        status.textContent = 'I couldn’t confirm delivery. Try again or reach me on LinkedIn.'
      }
    } catch {
      status.textContent = 'I couldn’t confirm delivery. Try again or reach me on LinkedIn.'
    } finally {
      sending = false
      window.turnstile.reset(widget)
    }
  })
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  script.onerror = () => pause(unavailable)
  script.onload = () => {
    widget = window.turnstile.render(challenge, {
      sitekey: challenge.dataset.sitekey, action: 'contact', size: 'flexible',
      callback() {
        if (!sending) button.disabled = false
        if (status.textContent === unavailable || status.textContent.startsWith('If the form')) status.textContent = ''
      },
      'expired-callback'() { button.disabled = true },
      'error-callback'() { pause(unavailable) }
    })
  }
  document.head.append(script)
})()
