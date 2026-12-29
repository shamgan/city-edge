// The page was opened straight from a folder: browsers do not load a game this way, so the page says what to do.
if (location.protocol === 'file:') { var o = document.querySelectorAll('.oops'); for (var i = 0; i < o.length; i++) { o[i].hidden = false; o[i].textContent = 'המשחק פועל מתוך אתר או מערכת למידה. מעלים אליהם את התיקייה או את קובץ ה־ZIP, ופותחים משם.'; } }
