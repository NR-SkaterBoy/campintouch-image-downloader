// ==UserScript==
// @name         CampInTouch Photo Downloader
// @author       NR-SkaterBoy
// @namespace    https://richardneuvald.com/
// @version      1.7
// @description  Download photos from CampInTouch
// @match        https://*.campintouch.com/*
// @grant        GM_download
// @license      MIT
// ==/UserScript==

(function () {
	'use strict'

	class CampInTouchDownloader {

		// ======================================================================================
		IMAGE_WIDTH = 60	// <--- Change these values to adjust the preview image size 		=
		IMAGE_HEIGHT = 60  	// <--- Change these values to adjust the preview image size 		=
		// ======================================================================================

		constructor() {
			this.styles = {
				panel: {
					position: 'fixed',
					top: '30px',
					right: '20px',
					backgroundColor: 'white',
					border: '1px solid #ccc',
					zIndex: '9999',
					padding: '5px',
					display: 'flex',
					flexDirection: 'column'
				},
				button: {
					padding: '3px 6px',
					cursor: 'pointer',
					border: '1px solid #ddd',
					borderRadius: '3px',
					backgroundColor: '#f9f9f9'
				},
				previewImage: {
					width: this.IMAGE_WIDTH + 'px',
					height: this.IMAGE_HEIGHT + 'px',
					objectFit: 'cover',
					border: '1px solid #ccc'
				},
				row: {
					display: 'flex',
					alignItems: 'center',
					gap: '5px',
					padding: '3px',
					borderBottom: '1px solid #eee'
				},
				contentDiv: {
					overflowY: 'auto',
					maxHeight: '80vh',
					display: 'flex',
					flexDirection: 'column',
					gap: '5px'
				},
				loading: {
					textAlign: 'center',
					fontSize: '14px',
					padding: '10px',
					color: '#666'
				},
				toggleButton: {
					padding: '3px 6px',
					cursor: 'pointer',
					border: '1px solid #ddd',
					borderRadius: '3px',
					backgroundColor: '#f0f0f0',
					marginBottom: '5px',
					fontWeight: 'bold'
				}
			}

			this.observer = null
			this.init()
		}


		/**
		 * Applies the given CSS styles to the specified HTML element.
		 *
		 * @param {HTMLElement} element - The target element to which styles will be applied.
		 * @param {Object} style - An object containing CSS property-value pairs.
		 */
		applyStyles(element, style) {
			Object.assign(element.style, style)
		}

		/**
		 * 
		 * @param {string} url The URL string to extract the filename from
		 * @returns {string|null} The extracted filename or null if not found
		 */
		extractFileName(url) {
			const match = url.match(/([a-f0-9-]+\.jpg)$/i)
			return match ? match[1] : null
		}

		/**
		 * Generates the S3 URL for the given filename based on the current page's seasonID and albumID.
		 * @param {string} fileName The filename to generate the URL for
		 * @returns {string|null} The generated S3 URL or null if seasonID or albumID not found
		 */
		generateS3YoomURL(fileName) {
			const url = window.location.href
			const match = url.match(/[?&]seasonID=(\d+)&albumID=(\d+)/)
			if (!match) return null
			return `https://campminder571.s3.amazonaws.com/mcmPhotos/${match[1]}/${match[2]}/zoomin/${fileName}`
		}

		/**
		 * Adds a new image row to the download panel if it doesn't already exist.
		 * @param {string} fileName The filename of the image
		 * @param {string} url The URL of the image
		 * @param {HTMLElement} contentDiv The container div where the row will be added
		 * @return {void}
		 */
		addImageRow(fileName, url, contentDiv) {
			if (contentDiv.querySelector(`[data-filename="${fileName}"]`)) return

			const row = document.createElement('div')
			row.dataset.filename = fileName
			this.applyStyles(row, this.styles.row)

			const preview = document.createElement('img')
			preview.src = url
			this.applyStyles(preview, this.styles.previewImage)
			row.appendChild(preview)

			const openBtn = document.createElement('button')
			openBtn.textContent = 'Open'
			this.applyStyles(openBtn, this.styles.button)
			openBtn.onclick = () => window.open(url, '_blank')
			row.appendChild(openBtn)

			const downloadBtn = document.createElement('button')
			downloadBtn.textContent = 'Download'
			this.applyStyles(downloadBtn, this.styles.button)
			downloadBtn.onclick = () => {
				GM_download({
					url: url,
					name: fileName,
					saveAs: true,
					onerror: (err) => alert(`Download failed: ${err}`)
				})
			}
			row.appendChild(downloadBtn)

			contentDiv.appendChild(row)
		}

		/**
		 * Creates the download panel and sets up the MutationObserver to monitor for new thumbnails.
		 */
		createDownloadPanel() {
			let panel = document.getElementById('downloadPanel')
			if (!panel) {
				panel = document.createElement('div')
				panel.id = 'downloadPanel'
				this.applyStyles(panel, this.styles.panel)
				document.body.appendChild(panel)

				// Toggle button
				const toggleBtn = document.createElement('button')
				toggleBtn.textContent = '☰'
				this.applyStyles(toggleBtn, this.styles.toggleButton)
				panel.appendChild(toggleBtn)

				// Scrollable content div
				const contentDiv = document.createElement('div')
				contentDiv.id = 'downloadContent'
				this.applyStyles(contentDiv, this.styles.contentDiv)
				panel.appendChild(contentDiv)

				// Toggle button functionality
				toggleBtn.onclick = () => {
					contentDiv.style.display = (contentDiv.style.display === 'none') ? 'flex' : 'none'
				}

				// Loading icon
				const loading = document.createElement('div')
				loading.id = 'loadingIcon'
				loading.textContent = '⏳ Loading...'
				this.applyStyles(loading, this.styles.loading)
				contentDiv.appendChild(loading)
			}

			const contentDiv = document.getElementById('downloadContent')
			if (!contentDiv) return

			// MutationObserver: watch for new thumbnails added to the DOM and add them to the panel automatically
			this.observer = new MutationObserver(() => {
				const divs = document.querySelectorAll('div.cmThumbnailImageWrapper')
				if (divs.length === 0) return

				// Remove loading icon
				const loadingIcon = document.getElementById('loadingIcon')
				if (loadingIcon) loadingIcon.remove()

				divs.forEach(div => {
					const bg = div.style.backgroundImage
					const match = bg.match(/url\(["']?(.*?)["']?\)/)
					if (!match) return
					const fileName = this.extractFileName(match[1])
					if (!fileName) return
					const url = this.generateS3YoomURL(fileName)
					if (url) this.addImageRow(fileName, url, contentDiv)
				})
			})

			this.observer.observe(document.body, { childList: true, subtree: true })
		}

		init() {
			// Wait for DOMContentLoaded
			if (document.readyState === 'loading') {
				document.addEventListener('DOMContentLoaded', () => this.createDownloadPanel())
			} else {
				this.createDownloadPanel()
			}
		}

		// Cleanup function to remove the panel and disconnect the observer
		destroy() {
			if (this.observer) {
				this.observer.disconnect()
			}

			const panel = document.getElementById('downloadPanel')
			if (panel) {
				panel.remove()
			}
		}
	}

	// Initialize the script
	new CampInTouchDownloader()
})()