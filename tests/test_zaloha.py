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
