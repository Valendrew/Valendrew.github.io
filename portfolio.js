(() => {
  const menu = document.querySelector('.experiments')
  document.addEventListener('click', event => {
    if (!menu.contains(event.target) || event.target.closest('a')) menu.open = false
  })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false
      menu.querySelector('summary').focus()
    }
  })
  document.addEventListener('focusin', event => {
    if (!menu.contains(event.target)) menu.open = false
  })

  const run = document.getElementById('quickRun')
  const status = document.getElementById('quickStatus')
  const stages = document.querySelectorAll('.stages b')
  const ms = time => time.toFixed(1) + ' ms'
  let active
  function finish(message) {
    active?.terminate()
    active = null
    status.textContent = message
    run.textContent = 'Run again'
  }
  window.addEventListener('pagehide', () => {
    if (active) finish('Stopped. Run again to measure this device.')
  })
  run.onclick = () => {
    if (active) return finish('Stopped. No new result.')
    stages.forEach(stage => stage.textContent = '–')
    status.textContent = 'Starting the browser benchmark…'
    run.textContent = 'Stop'
    try {
      const worker = new Worker('inference.js')
      active = worker
      worker.onerror = () => {
        if (worker === active) finish('Couldn’t load the benchmark. Check your connection and try again.')
      }
      worker.onmessage = ({ data }) => {
        if (active !== worker) return
        if (data.message) status.textContent = data.message
        else if (data.error) finish('Benchmark unavailable. ' + data.error)
        else {
          const median = data.warm.sort((a,b) => a.total - b.total)[1]
          const times = [median.prepare, median.inferenceAndReadback, median.postprocess]
          stages.forEach((stage, i) => stage.textContent = ms(times[i]))
          finish(ms(median.total) + ' to a usable depth map. Median of three warm runs, excluding model loading and display.')
        }
      }
      worker.postMessage({ w: 210, h: 280, backend: 'wasm', timingOnly: true })
    } catch {
      finish('This browser could not start the benchmark.')
    }
  }
})()

;(() => {
  const viewer = document.querySelector('.viewer')
  const study = document.querySelector('#shape h2')
  const mobile = matchMedia('(max-width:760px)')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function reveal() {
    const top = study.getBoundingClientRect().top
    const progress = mobile.matches || study.parentElement.getBoundingClientRect().top <= 80 ? 1 : Math.min(1, Math.max(0, (0.91 - top / innerHeight) / 0.34))
    const ready = progress === 1
    viewer.classList.toggle('ready', ready)
    viewer.style.setProperty('--reveal', reduced.matches ? '0%' : progress * 49 + '%')
    viewer.querySelector('canvas').setAttribute('aria-hidden', String(!ready))
  }
  reveal()
  addEventListener('scroll', reveal, {passive:true})
  addEventListener('resize', reveal)
  if ('IntersectionObserver' in window && !reduced.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.15) continue
        entry.target.classList.remove('entering')
        observer.unobserve(entry.target)
      }
    }, {threshold:0.15})
    for (const section of document.querySelectorAll('.studies article,.runtime,.tools,.personalWork')) {
      if (section.getBoundingClientRect().top < innerHeight) continue
      section.classList.add('entering')
      observer.observe(section)
    }
  }
})()
