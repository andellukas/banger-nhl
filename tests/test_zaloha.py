"""zaloha-v1.0: když NHL neodpovídá, model dostane rozpis, výsledky i tabulku ze zálohy."""
from core43se import zaloha as Z


def _pripravit(tmp_path, monkeypatch):
    (tmp_path / "a").mkdir()
    monkeypatch.setattr(Z, "MISTA", [tmp_path / "a"])
    g = {"id": 1, "gameType": 2, "gameDate": "2026-12-26", "startTimeUTC": "2026-12-27T03:00:00Z", "gameState": "FUT",
         "homeTeam": {"abbrev": "SJS"}, "awayTeam": {"abbrev": "VGK"}}
    Z.zapamatuj("https://api-web.nhle.com/v1/club-schedule-season/SJS/now", {"games": [g]})
    Z.zapamatuj("https://api-web.nhle.com/v1/standings/now", {"standings": [{"teamAbbrev": {"default": "SJS"}, "gamesPlayed": 1}]})


def test_score_z_rozpisu_a_espn(tmp_path, monkeypatch):
    _pripravit(tmp_path, monkeypatch)
    monkeypatch.setattr(Z, "_espn_den", lambda d: {("SJS", "VGK"): {"state": "OFF", "start": "", "home": 3, "away": 4, "konec": "SO"}})
    g = Z.nahrada("https://api-web.nhle.com/v1/score/2026-12-26")["games"][0]
    assert g["id"] == 1 and g["gameState"] == "OFF" and g["awayTeam"]["score"] == 4 and g["gameOutcome"]["lastPeriodType"] == "SO"
    assert Z.nahrada("https://api-web.nhle.com/v1/club-schedule-season/VGK/now")["games"][0]["homeTeam"]["score"] == 3


def test_tabulka_a_neznama_adresa(tmp_path, monkeypatch):
    _pripravit(tmp_path, monkeypatch)
    assert Z.nahrada("https://api-web.nhle.com/v1/standings/now")["standings"][0]["gamesPlayed"] == 1
    assert Z.nahrada("https://api-web.nhle.com/v1/roster/SJS/current") is None


def test_bez_espn_jede_rozpis(tmp_path, monkeypatch):
    _pripravit(tmp_path, monkeypatch)
    def chyba(d): raise OSError("ESPN nejede")
    monkeypatch.setattr(Z, "_espn_den", chyba)
    assert Z.nahrada("https://api-web.nhle.com/v1/score/2026-12-26")["games"][0]["gameState"] == "FUT"


def test_tyden_pro_skripty(tmp_path, monkeypatch):
    _pripravit(tmp_path, monkeypatch)
    w = Z.nahrada("https://api-web.nhle.com/v1/schedule/2026-12-26")
    assert w["gameWeek"][0]["date"] == "2026-12-26" and w["gameWeek"][0]["games"][0]["id"] == 1


def test_moneypuck_strely_ve_tvaru_nhl():
    from backtest import pbp
    rows = [{"game_id": "20611", "isHomeTeam": "1", "xCordAdjusted": "80", "yCordAdjusted": "-5", "homeSkatersOnIce": "5", "awaySkatersOnIce": "4",
             "shotType": "WRIST", "shotOnEmptyNet": "0", "shotRebound": "1", "shotRush": "0", "timeSinceLastEvent": "2", "period": "2",
             "time": "1500", "goal": "1", "goalieIdForShot": "8475883", "shooterPlayerId": "8478402", "homeTeamCode": "SJS", "awayTeamCode": "VGK"}]
    g = pbp.mp_compact_rows(rows, 20252026)[2025020611]
    s = g["shots"][0]
    assert g["home"] == "SJS" and s["h"] == 1 and s["own"] == 5 and s["opp"] == 4 and s["type"] == "wrist" and s["goal"] == 1
    assert s["dist"] == round(((89 - 80) ** 2 + 5 ** 2) ** 0.5, 1) and s["rx"] == 80 and g["starters"]["away"] == 8475883
