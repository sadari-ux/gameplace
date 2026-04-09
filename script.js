// --- LOGIC NHẠC YOUTUBE ---
let youtubePlayer;
const normalMusicId = "ZZRIYy8FcW8"; // Nhạc bạn gửi
const bossMusicId = "olRiO4vn20o";   

function onYouTubeIframeAPIReady() {
    youtubePlayer = new YT.Player('player', {
        height: '0', width: '0',
        videoId: normalMusicId,
        playerVars: { 'autoplay': 0, 'loop': 1, 'playlist': normalMusicId },
        events: { 'onReady': onPlayerReady }
    });
}

function onPlayerReady(event) { 
    // GIẢM ÂM LƯỢNG XUỐNG 50%
    event.target.setVolume(50);
    console.log("Music Ready at 50% Volume"); 
}

function toggleMusic() {
    const state = youtubePlayer.getPlayerState();
    if (state === 1) {
        youtubePlayer.pauseVideo();
        document.getElementById('btn-music').innerText = "🎵 Bật Nhạc";
    } else {
        youtubePlayer.playVideo();
        document.getElementById('btn-music').innerText = "⏸ Tạm Dừng";
    }
}

function changeMusic(isBoss) {
    if (!youtubePlayer) return;
    const newId = isBoss ? bossMusicId : normalMusicId;
    youtubePlayer.loadVideoById({ videoId: newId, suggestedQuality: 'small' });
    // Đảm bảo video mới cũng ở mức 50%
    youtubePlayer.setVolume(50);
}

// --- BIẾN GAME ---
const basePlayerStats = { hp: 100, atk: 15 };
let stats = { hpPoints: 0, atkPoints: 0, energyPoints: 0, availablePoints: 0 };
let player = { hp: 100, maxHp: 100, attack: 15, energy: 0, maxEnergy: 6, bag: { hp: 5, mp: 5 } };
let enemy = { hp: 100, maxHp: 100, attack: 12, level: 1, isBoss: false };
let isGameOver = false, isDefending = false, indicatorPos = 0, animFrame;

function updateUI() {
    document.getElementById('player-hp').style.width = (player.hp / player.maxHp * 100) + "%";
    document.getElementById('player-hp-text').innerText = `${Math.max(0, Math.floor(player.hp))} / ${player.maxHp}`;
    document.getElementById('enemy-hp').style.width = (enemy.hp / enemy.maxHp * 100) + "%";
    document.getElementById('enemy-hp-text').innerText = `${Math.max(0, Math.floor(enemy.hp))} / ${enemy.maxHp}`;
    document.getElementById('hp-count').innerText = player.bag.hp;
    document.getElementById('mp-count').innerText = player.bag.mp;
    document.getElementById('stat-points').innerText = stats.availablePoints;

    const nameLabel = document.getElementById('enemy-name');
    if (enemy.isBoss) {
        nameLabel.innerText = `👑 KING SLIME (BOSS TẦNG ${enemy.level})`;
        nameLabel.className = "boss-text";
    } else {
        nameLabel.innerText = `Quái Vật Tầng ${enemy.level}`;
        nameLabel.className = "";
    }

    document.getElementById('val-hp-p').innerText = stats.hpPoints;
    document.getElementById('val-atk-p').innerText = stats.atkPoints;
    document.getElementById('val-eng-p').innerText = stats.energyPoints;

    const slots = document.querySelectorAll('.energy-slot');
    slots.forEach((s, i) => i < player.energy ? s.classList.add('active') : s.classList.remove('active'));
}

function log(m) { document.getElementById('battle-log').innerText = m; }

function upgradeStat(type) {
    if (stats.availablePoints <= 0) return;
    if (type === 'hp') {
        stats.hpPoints++;
        player.maxHp = Math.floor(basePlayerStats.hp * (1 + (0.2 * stats.hpPoints)));
        player.hp = player.maxHp;
    } else if (type === 'atk') {
        stats.atkPoints++;
        player.attack = Math.floor(basePlayerStats.atk * (1 + (0.2 * stats.atkPoints)));
    } else if (type === 'energy' && stats.energyPoints < 9) {
        stats.energyPoints++;
    }
    stats.availablePoints--;
    updateUI();
}

function closeStats() {
    if (stats.availablePoints > 0) return alert("Dùng hết điểm!");
    document.getElementById('stats-menu').style.display = 'none';
    player.energy = 0; 
    toggleBtns(false);
    updateUI();
}

function toggleBag() {
    if (isGameOver || isDefending) return;
    let m = document.getElementById('inventory-menu');
    m.style.display = m.style.display === 'none' ? 'block' : 'none';
}

function useItem(type) {
    if (type === 'hp' && player.bag.hp > 0) {
        player.hp = Math.min(player.maxHp, player.hp + Math.floor(player.maxHp * 0.2));
        player.bag.hp--;
        log(`Dùng Bình HP.`); endTurn(true);
    } else if (type === 'mp' && player.bag.mp > 0) {
        player.energy = Math.min(player.maxEnergy, player.energy + 2);
        player.bag.mp--;
        log(`Dùng Bình MP.`); endTurn(true);
    }
}

function useSkill(type) {
    if (isGameOver || isDefending) return;
    let cost = 0, dmg = 0;
    if (type === 'heavy') { cost = 2; dmg = player.attack * 2; }
    else if (type === 'triple') { cost = 3; dmg = (player.attack * 1.4) * 3; }
    else if (type === 'ultimate') { cost = 6; dmg = (player.attack * 1.5) * 5; }

    if (player.energy >= cost) {
        player.energy -= cost; 
        enemy.hp -= Math.floor(dmg);
        log(`Kỹ năng! -${Math.floor(dmg)} HP.`); endTurn(true);
    } else log(`Cần ${cost} MP!`);
}

function playerAction(type) {
    if (isGameOver || isDefending) return;
    if (type === 'attack') {
        let d = player.attack + Math.floor(Math.random() * 5);
        enemy.hp -= d; log(`Tấn công: -${d} HP.`); endTurn(false);
    } else if (type === 'meditate') {
        player.energy = Math.min(player.maxEnergy, player.energy + 1);
        log("Thiền... +1 MP."); endTurn(true);
    }
}

function endTurn(skipBonus) {
    document.getElementById('inventory-menu').style.display = 'none';
    if (!skipBonus) {
        let luck = 0.05 + (stats.energyPoints * 0.05);
        player.energy = Math.min(player.maxEnergy, player.energy + (Math.random() < luck ? 2 : 1));
    }
    updateUI();
    if (!checkBattle()) { toggleBtns(true); setTimeout(enemyAttack, 1000); }
}

function enemyAttack() {
    if (isGameOver) return;
    log(`Quái vật tấn công!`);
    document.getElementById('defend-ui').style.visibility = 'visible';
    isDefending = true; indicatorPos = 0; runIndicator();
}

function runIndicator() {
    if (!isDefending) return;
    indicatorPos += 3;
    document.getElementById('indicator').style.left = indicatorPos + "px";
    if (indicatorPos >= 390) { resolveDef(false); return; }
    animFrame = requestAnimationFrame(runIndicator);
}

window.addEventListener('keydown', (e) => {
    if (e.code === "Space" && isDefending) resolveDef(true);
});

function resolveDef(pressed) {
    cancelAnimationFrame(animFrame);
    let p = (indicatorPos / 400) * 100;
    let d = enemy.attack;
    if (pressed && p >= 44 && p <= 56) log("⚡ NÉ HOÀN HẢO!"); 
    else if (pressed && p >= 25 && p <= 75) { player.hp -= Math.floor(d * 0.5); log(`🛡️ ĐỠ! -${Math.floor(d * 0.5)} HP.`); } 
    else { player.hp -= d; log(`💥 TRÚNG ĐÒN! -${d} HP.`); }
    isDefending = false; updateUI();
    setTimeout(() => {
        document.getElementById('defend-ui').style.visibility = 'hidden';
        if (!checkBattle()) toggleBtns(false);
    }, 1000);
}

function checkBattle() {
    if (player.hp <= 0) {
        isGameOver = true; log("THẤT BẠI!");
        document.getElementById('btn-restart').style.display = 'block';
        toggleBtns(true); return true;
    }
    if (enemy.hp <= 0) {
        let prevHp = enemy.maxHp;
        let prevAtk = enemy.attack;
        if (enemy.isBoss) { prevHp /= 2; prevAtk /= 1.5; }
        enemy.level++;
        if (enemy.level % 5 === 0) {
            enemy.isBoss = true;
            enemy.maxHp = Math.floor((prevHp * 1.2) * 2);
            enemy.attack = Math.floor((prevAtk * 1.2) * 1.5);
            changeMusic(true);
        } else {
            if (enemy.isBoss) changeMusic(false);
            enemy.isBoss = false;
            enemy.maxHp = Math.floor(prevHp * 1.2);
            enemy.attack = Math.floor(prevAtk * 1.2);
        }
        enemy.hp = enemy.maxHp;
        stats.availablePoints += 3;
        document.getElementById('stats-menu').style.display = 'block';
        toggleBtns(true); updateUI(); return true;
    }
    return false;
}

function restartGame() { location.reload(); }
function toggleBtns(s) {
    const b = document.querySelectorAll('.controls button, .skill-btn');
    b.forEach(x => { if(x.id !== 'btn-restart') x.disabled = s; });
}
updateUI();