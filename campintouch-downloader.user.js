// ==UserScript==
// @name         CampInTouch Photo Downloader
// @author       NR-SkaterBoy
// @namespace    https://richardneuvald.com/
// @version      1.5
// @description  Download photos from CampInTouch
// @match        https://*.campintouch.com/*
// @grant        GM_download
// @license      MIT
// ==/UserScript==

(function () {
	'use strict'

	function extractFileName(url) {
		const match = url.match(/([a-f0-9-]+\.jpg)$/i)
		return match ? match[1] : null
	}

	function generateS3YoomURL(fileName) {
		const url = window.location.href
		const match = url.match(/[?&]seasonID=(\d+)&albumID=(\d+)/)
		if (!match) return null
		return `https://campminder571.s3.amazonaws.com/mcmPhotos/${match[1]}/${match[2]}/zoomin/${fileName}`
	}

	function addImageRow(fileName, url, contentDiv) {
		if (contentDiv.querySelector(`[data-filename="${fileName}"]`)) return

		const row = document.createElement('div')
		row.style.display = 'flex'
		row.style.alignItems = 'center'
		row.style.gap = '5px'
		row.dataset.filename = fileName

		const preview = document.createElement('img')
		preview.src = url
		preview.style.width = '40px'
		preview.style.height = '40px'
		preview.style.objectFit = 'cover'
		preview.style.border = '1px solid #ccc'
		row.appendChild(preview)

		const openBtn = document.createElement('button')
		openBtn.textContent = 'Open'
		openBtn.style.padding = '3px 6px'
		openBtn.style.cursor = 'pointer'
		openBtn.onclick = () => window.open(url, '_blank')
		row.appendChild(openBtn)

		const downloadBtn = document.createElement('button')
		downloadBtn.textContent = 'Download'
		downloadBtn.style.padding = '3px 6px'
		downloadBtn.style.cursor = 'pointer'
		downloadBtn.onclick = () => {
			GM_download({ url: url, name: fileName, saveAs: true })
		}
		row.appendChild(downloadBtn)

		contentDiv.appendChild(row)
	}

	function createDownloadPanel() {
		let panel = document.getElementById('downloadPanel')
		if (!panel) {
			panel = document.createElement('div')
			panel.id = 'downloadPanel'
			panel.style.position = 'fixed'
			panel.style.top = '30px'
			panel.style.right = '20px'
			panel.style.width = 'auto'
			panel.style.backgroundColor = 'white'
			panel.style.border = '1px solid #ccc'
			panel.style.zIndex = '9999'
			panel.style.padding = '5px'
			panel.style.display = 'flex'
			panel.style.flexDirection = 'column'
			document.body.appendChild(panel)

			// Toggle button
			const toggleBtn = document.createElement('button')
			toggleBtn.textContent = '☰'
			toggleBtn.style.padding = '3px 6px'
			toggleBtn.style.cursor = 'pointer'
			toggleBtn.style.marginBottom = '5px'
			panel.appendChild(toggleBtn)

			// Scrollable content div
			const contentDiv = document.createElement('div')
			contentDiv.id = 'downloadContent'
			contentDiv.style.overflowY = 'auto'
			contentDiv.style.maxHeight = '80vh'
			contentDiv.style.display = 'flex'
			contentDiv.style.flexDirection = 'column'
			contentDiv.style.gap = '5px'
			panel.appendChild(contentDiv)

			// Toggle button functionality
			toggleBtn.onclick = () => {
				contentDiv.style.display = (contentDiv.style.display === 'none') ? 'flex' : 'none'
			}

			// Loading icon
			const loading = document.createElement('div')
			loading.id = 'loadingIcon'
			loading.textContent = '⏳ Loading...'
			loading.style.textAlign = 'center'
			loading.style.fontSize = '14px'
			loading.style.padding = '10px'
			contentDiv.appendChild(loading)
		}

		const contentDiv = document.getElementById('downloadContent')
		if (!contentDiv) return

		// MutationObserver: watch for new thumbnails added to the DOM and add them to the panel automatically
		const observer = new MutationObserver(() => {
			const divs = document.querySelectorAll('div.cmThumbnailImageWrapper')
			if (divs.length === 0) return

			// Remove loading icon
			const loadingIcon = document.getElementById('loadingIcon')
			if (loadingIcon) loadingIcon.remove()

			divs.forEach(div => {
				const bg = div.style.backgroundImage
				const match = bg.match(/url\(["']?(.*?)["']?\)/)
				if (!match) return
				const fileName = extractFileName(match[1])
				if (!fileName) return
				const url = generateS3YoomURL(fileName)
				addImageRow(fileName, url, contentDiv)
			})
		})

		observer.observe(document.body, { childList: true, subtree: true })
	}

	createDownloadPanel()
})()
