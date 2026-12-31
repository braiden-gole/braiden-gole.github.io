(function initializeQuickNavScrollbars() {
    const navigationContainers = document.querySelectorAll('nav[aria-label="Quick Navigation"]')

    if (!navigationContainers || navigationContainers.length === 0) {
        return
    }

    navigationContainers.forEach((navigationElement) => {
        const navBarElement = navigationElement.querySelector("[data-nav-scroll-bar]")
        const railElement = navigationElement.querySelector("[data-nav-rail]")
        const thumbElement = navigationElement.querySelector("[data-nav-rail-thumb]")

        if (!navBarElement || !railElement || !thumbElement) {
            return
        }

        let isDraggingThumb = false
        let activePointerId = null
        let dragStartClientX = 0
        let dragStartScrollLeft = 0
        let interactionFadeTimeoutId = null

        const pulseMobileInteraction = () => {
            railElement.classList.add("is-interacting")

            if (interactionFadeTimeoutId !== null) {
                window.clearTimeout(interactionFadeTimeoutId)
            }

            interactionFadeTimeoutId = window.setTimeout(() => {
                if (!isDraggingThumb) {
                    railElement.classList.remove("is-interacting")
                }
            }, 1400)
        }

        const syncRailMetrics = () => {
            const clientWidth = navBarElement.clientWidth || 0
            const scrollWidth = navBarElement.scrollWidth || 0
            const maxScrollLeft = Math.max(0, scrollWidth - clientWidth)

            if (maxScrollLeft <= 0) {
                railElement.classList.remove("is-overflowing", "is-dragging", "is-interacting")
                return
            }

            railElement.classList.add("is-overflowing")

            const trackWidth = railElement.clientWidth || 0

            if (trackWidth <= 0) {
                return
            }

            const rawThumbWidth = (clientWidth / scrollWidth) * trackWidth
            const thumbWidth = Math.max(40, Math.min(trackWidth, rawThumbWidth))
            const maxThumbOffset = Math.max(1, trackWidth - thumbWidth)
            const currentScrollLeft = navBarElement.scrollLeft || 0
            const scrollRatio = Math.max(0, Math.min(1, currentScrollLeft / maxScrollLeft))

            thumbElement.style.width = `${thumbWidth}px`
            thumbElement.style.transform = `translate3d(${scrollRatio * maxThumbOffset}px, 0, 0)`
        }

        const finishThumbDrag = (event) => {
            if (!isDraggingThumb) {
                return
            }

            if (event && activePointerId !== null && event.pointerId !== activePointerId) {
                return
            }

            if (activePointerId !== null && thumbElement.hasPointerCapture) {
                try {
                    if (thumbElement.hasPointerCapture(activePointerId)) {
                        thumbElement.releasePointerCapture(activePointerId)
                    }
                } catch (_releaseError) {
                }
            }

            isDraggingThumb = false
            activePointerId = null

            railElement.classList.remove("is-dragging")

            pulseMobileInteraction()
        }

        navBarElement.addEventListener("scroll", () => {
            syncRailMetrics()
            pulseMobileInteraction()
        }, { passive: true })

        window.addEventListener("resize", syncRailMetrics, { passive: true })

        if (typeof ResizeObserver !== "undefined") {
            const resizeObserver = new ResizeObserver(syncRailMetrics)

            resizeObserver.observe(navBarElement)
            resizeObserver.observe(railElement)
        }

        railElement.addEventListener("pointerdown", (event) => {
            if (event.button !== 0 || event.target === thumbElement) {
                return
            }

            event.preventDefault()

            const clientWidth = navBarElement.clientWidth || 0
            const scrollWidth = navBarElement.scrollWidth || 0
            const maxScrollLeft = Math.max(0, scrollWidth - clientWidth)

            if (maxScrollLeft <= 0) {
                return
            }

            const trackRect = railElement.getBoundingClientRect()
            const thumbWidth = thumbElement.getBoundingClientRect().width
            const maxThumbOffset = Math.max(1, trackRect.width - thumbWidth)
            const clickOffset = event.clientX - trackRect.left
            const targetRatio = Math.max(0, Math.min(1, (clickOffset - thumbWidth / 2) / maxThumbOffset))

            pulseMobileInteraction()

            navBarElement.scrollTo({
                left: targetRatio * maxScrollLeft,
                behavior: "smooth"
            })
        })

        thumbElement.addEventListener("pointerdown", (event) => {
            if (event.button !== 0 && event.pointerType === "mouse") {
                return
            }
            const clientWidth = navBarElement.clientWidth || 0
            const scrollWidth = navBarElement.scrollWidth || 0

            if (scrollWidth <= clientWidth) {
                return
            }

            event.preventDefault()
            event.stopPropagation()

            isDraggingThumb = true
            activePointerId = event.pointerId
            dragStartClientX = event.clientX
            dragStartScrollLeft = navBarElement.scrollLeft || 0

            railElement.classList.add("is-dragging", "is-interacting")

            if (thumbElement.setPointerCapture) {
                try {
                    thumbElement.setPointerCapture(event.pointerId)
                } catch (_captureError) {
                }
            }
        })

        document.addEventListener("pointermove", (event) => {
            if (!isDraggingThumb) {
                return
            }
            if (activePointerId !== null && event.pointerId !== activePointerId) {
                return
            }

            const clientWidth = navBarElement.clientWidth || 0
            const scrollWidth = navBarElement.scrollWidth || 0
            const maxScrollLeft = Math.max(0, scrollWidth - clientWidth)

            if (maxScrollLeft <= 0) {
                return
            }

            const trackWidth = railElement.clientWidth || 0
            const thumbWidth = thumbElement.getBoundingClientRect().width
            const maxThumbOffset = Math.max(1, trackWidth - thumbWidth)
            const deltaX = event.clientX - dragStartClientX

            navBarElement.scrollLeft = Math.max(
                0,
                Math.min(maxScrollLeft, dragStartScrollLeft + (deltaX / maxThumbOffset) * maxScrollLeft)
            )
        })

        document.addEventListener("pointerup", finishThumbDrag)
        document.addEventListener("pointercancel", finishThumbDrag)
        window.addEventListener("blur", () => finishThumbDrag(null))

        syncRailMetrics()
    })
})()