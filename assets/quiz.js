/* Reusable interactive quiz widget for lessons */
(function () {
  function initQuizzes() {
    const cards = document.querySelectorAll('.quiz-card');
    cards.forEach((card) => {
      const correctIdx = parseInt(card.dataset.correct, 10);
      const explainOk = card.dataset.explainOk || '回答正确。';
      const explainErr = card.dataset.explainErr || '再思考一下。';
      const buttons = card.querySelectorAll('.quiz-opt');
      const feedback = card.querySelector('.quiz-feedback');

      buttons.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
          buttons.forEach((b) => {
            b.disabled = true;
          });
          if (idx === correctIdx) {
            btn.classList.add('correct');
            feedback.textContent = '✓ ' + explainOk;
            feedback.className = 'quiz-feedback show ok';
          } else {
            btn.classList.add('wrong');
            if (buttons[correctIdx]) {
              buttons[correctIdx].classList.add('correct');
            }
            feedback.textContent = '✗ ' + explainErr;
            feedback.className = 'quiz-feedback show err';
          }
        });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initQuizzes);
  } else {
    initQuizzes();
  }
})();
