/* Datei: sql/1_create_schema.sql
  Zweck: Definition des Datenbankschemas (Tabellen, Indizes, Constraints)
  (c) - Dr. Ralf Korell, 2025/26

  # Modified: 26.11.2025, 20:40 - Added partner_feedback table and comment column to ratings
  # Modified: 27.11.2025, 13:50 - Added critical indices for analysis query performance (AP 5)
  # Modified: 28.11.2025, 14:00 - AP 22: Synchronized schema with production DB (added app_texts, session_token, missing indices)
  # Modified: 28.11.2025, 14:20 - AP 23.1: Added stored function get_department_subtree for recursive hierarchy lookup
  # Modified: 28.11.2025, 14:30 - AP 23.2: Added view_ratings_extended to simplify PHP joins
  # Modified: 28.11.2025, 15:00 - FIX AP 23.2: Added missing participant_id to view_ratings_extended
  # Modified: 28.11.2025, 18:00 - AP 29.1: Added admin_users table for authentication
  # Modified: 29.11.2025, 20:30 - AP 33: Added main analysis function calculate_partner_bilanz
  # Modified: 29.11.2025, 22:45 - AP 34: Updated calculate_partner_bilanz to use V2.3 Linear Model (No Rounding)
  # Modified: 30.11.2025 - AP 36: Changed ratings_score_check constraint from 1-10 to 1-5
  # Modified: 30.11.2025, 11:55 - AP 40: Fixed criteria sorting in get_partner_matrix_details (sort_order instead of name)
# Modified: 22.01.2026 - AP 47a: Added be_geo_id column to partners table
# Modified: 23.01.2026 - FIX: Awareness-Berechnung dynamisch (SELECT COUNT FROM criteria statt hardcoded 20)
# Modified: 2026-02-13 - AP 48: ON DELETE CASCADE für participants→surveys, ratings→participants, partner_feedback→participants
# Modified: 2026-02-14 - AP 50: ip_hash VARCHAR(64) in participants, idx_participants_ip_hash
# Modified: 2026-02-14 - AP 50: pgcrypto Extension, view_survey_fraud
# Modified: 2026-02-14 - AP 50: p_exclude_ids Parameter in allen 3 Funktionen, view_survey_fraud mit mode_score
# Modified: 2026-03-02 - AP 56: display_order in departments, get_area_distribution() Funktion
# Modified: 2026-03-02 - AP 57: logo_file in partners, calculate_partner_bilanz() erweitert
# Modified: 2026-03-13 - AP 59: NPS-Schwellen (Promoter ≥7, Detractor ≤4), NPS-Verteilung (3 neue Spalten)
# Modified: 2026-03-13 - Bugfix: Geister-Bewertungen ausschließen (num_assessors + area_distribution mit Feedback-Prüfung)
# Modified: 2026-03-14 - QS: detractorPct direkt, view_ratings_v2 entfernt
# Modified: 2026-03-14 - Export: export_raw_data() Funktion für denormalisierten CSV-Dump
# Modified: 2026-03-14 - DROP-Statements in 0_destroy_database.sql ausgelagert, CREATE TABLE IF NOT EXISTS
# Modified: 2026-03-14 - Bugfix: get_partner_matrix_details fehlte score IS NOT NULL Filter (verfälschte gewichteten Durchschnitt)
# Modified: 2026-04-10 - AP 61: view_survey_fraud IP-Duplikat nur bei gleicher Abteilung (PARTITION BY + department_id)
# Modified: 2026-04-23 - AP 61: calculate_partner_bilanz um bias-Spalte erweitert (AVG Manager/Team-Differenz)
# Modified: 2026-04-23 - AP 61: Action-Item Schwelle f_perf <= -0.8 (Performance ≤ 2.2)
# Modified: 2026-05-08 11:30 - get_partner_matrix_details liefert imp/perf ungerundet (perf_mgr/perf_team bleiben ROUND)
# Modified: 2026-05-08 13:10 - calculate_partner_bilanz: count_neg/score_neg mit f_imp>0 AND f_perf<=0 (perf=3 → Potenzial)
# Modified: 2026-05-09 - Quadrant-Seite: short_name VARCHAR(12) in partners (Kurzlabel für Strip-/Quadrant-Plots)
# Modified: 2026-05-11 - AP 47b: Tabellen metric_definitions + partner_metrics (Key-Value-Modell mit JSONB für quantitative Daten)
*/

-- Voraussetzung: Datenbank und User müssen vor Ausführung dieses Skripts existieren.
-- Die CREATE-Befehle stehen (auskommentiert) in /etc/partneranalyse/db_connect.php.

-- pgcrypto für DB-seitiges Hashing (z.B. Migration bestehender IPs)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Destruktive Befehle (DROP TABLE/FUNCTION/VIEW) stehen in 0_destroy_database.sql.
-- Diese Datei ist idempotent: kann auf bestehender DB ausgeführt werden ohne Datenverlust.

-- 1. App Texte (Tooltips & Statische Texte)
CREATE TABLE IF NOT EXISTS app_texts (
    id SERIAL PRIMARY KEY,
    category VARCHAR(50),
    content TEXT
);

-- 2. Kampagnen
CREATE TABLE IF NOT EXISTS surveys (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT FALSE,
    description TEXT,
    test_mode BOOLEAN DEFAULT FALSE,
    ranking_mode BOOLEAN DEFAULT FALSE
);

-- 3. Abteilungen (Hierarchie)
CREATE TABLE IF NOT EXISTS departments (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    parent_id INTEGER REFERENCES departments(id),
    level_depth INTEGER,
    description TEXT,
    display_order INTEGER
);

-- 4. Partner
CREATE TABLE IF NOT EXISTS partners (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    be_geo_id INTEGER UNIQUE,
    sortgroup INTEGER,
    active BOOLEAN DEFAULT TRUE,
    logo_file VARCHAR(200),
    short_name VARCHAR(12)
);

-- 5. Kriterien
CREATE TABLE IF NOT EXISTS criteria (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    category VARCHAR(50),
    sort_order INTEGER,
    description TEXT
);

-- 5a. Metrik-Definitionen (AP 47b) — Lookup für quantitative Datenpunkte
-- Schema-Konzept: Key-Value mit JSONB, neue Metriken brauchen keine Schema-Änderung,
-- nur einen Eintrag in dieser Tabelle. Siehe docs/cpqi_gesamtdoku.md Kapitel 9.
CREATE TABLE IF NOT EXISTS metric_definitions (
    id SERIAL PRIMARY KEY,
    key VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    data_type VARCHAR(20) NOT NULL CHECK (data_type IN ('numeric','integer','text','json')),
    unit VARCHAR(20),
    category VARCHAR(50),
    links_to_criterion_id INTEGER REFERENCES criteria(id),
    sort_order INTEGER,
    is_active BOOLEAN DEFAULT TRUE,
    is_required BOOLEAN DEFAULT FALSE,
    min_value NUMERIC,
    max_value NUMERIC,
    allowed_values TEXT[],
    validation_hint TEXT
);

-- 5b. Partner-Metriken (AP 47b) — Daten pro (Partner × Metrik × Fiscal Year)
-- Wert als JSONB ({"v": <wert>} für Einzelwerte oder {"key": <wert>, ...} für Splits).
-- Historisierung über created_at + valid_to (NULL = aktuell gültig).
CREATE TABLE IF NOT EXISTS partner_metrics (
    id SERIAL PRIMARY KEY,
    partner_id INTEGER NOT NULL REFERENCES partners(id) ON DELETE CASCADE,
    metric_id  INTEGER NOT NULL REFERENCES metric_definitions(id) ON DELETE CASCADE,
    fiscal_year VARCHAR(20),
    value JSONB NOT NULL,
    source VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    valid_to   TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_partner_metrics_partner ON partner_metrics(partner_id);
CREATE INDEX IF NOT EXISTS idx_partner_metrics_metric  ON partner_metrics(metric_id);
CREATE INDEX IF NOT EXISTS idx_partner_metrics_active  ON partner_metrics(valid_to) WHERE valid_to IS NULL;

-- 6. Teilnehmer
CREATE TABLE IF NOT EXISTS participants (
    id SERIAL PRIMARY KEY,
    survey_id INTEGER REFERENCES surveys(id) ON DELETE CASCADE,
    department_id INTEGER REFERENCES departments(id),
    session_token VARCHAR(100),
    is_manager BOOLEAN DEFAULT FALSE,
    name VARCHAR(100),
    email VARCHAR(200),
    ip_hash VARCHAR(64),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Bewertungen
CREATE TABLE IF NOT EXISTS ratings (
    id BIGSERIAL PRIMARY KEY,
    participant_id INTEGER REFERENCES participants(id) ON DELETE CASCADE,
    criterion_id INTEGER REFERENCES criteria(id),
    partner_id INTEGER REFERENCES partners(id),
    rating_type VARCHAR(20),
    score INTEGER,
    comment TEXT,
    CONSTRAINT ratings_rating_type_check CHECK (rating_type IN ('importance', 'performance')),
    CONSTRAINT ratings_score_check CHECK ((score BETWEEN 1 AND 5) OR score IS NULL),
    CONSTRAINT unique_vote_per_survey UNIQUE (participant_id, criterion_id, partner_id, rating_type)
);

-- 8. Partner Feedback (Kopfdaten: Frequenz, NPS, Globaler Kommentar)
CREATE TABLE IF NOT EXISTS partner_feedback (
    id BIGSERIAL PRIMARY KEY,
    participant_id INTEGER REFERENCES participants(id) ON DELETE CASCADE,
    partner_id INTEGER REFERENCES partners(id),
    interaction_frequency INTEGER,
    nps_score INTEGER,
    general_comment TEXT,
    CONSTRAINT unique_feedback UNIQUE (participant_id, partner_id)
);

-- 9. Authentifizierung (AP 29.1)
CREATE TABLE IF NOT EXISTS admin_users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL
);

-- --- INDIZES (Synchronisiert mit DB Stand AP 22) ---

-- Departments
CREATE INDEX idx_departments_parent ON departments(parent_id);

-- Partners
CREATE INDEX idx_partner_active ON partners(active);

-- Surveys
CREATE INDEX idx_survey_active ON surveys(is_active);

-- Participants
CREATE INDEX idx_participants_department ON participants(department_id);
CREATE INDEX idx_participants_manager ON participants(is_manager);
CREATE INDEX idx_participants_survey ON participants(survey_id);
CREATE INDEX idx_participants_ip_hash ON participants(ip_hash);

-- Ratings
CREATE INDEX idx_ratings_criterion ON ratings(criterion_id);
CREATE INDEX idx_ratings_participant ON ratings(participant_id);
CREATE INDEX idx_ratings_partner ON ratings(partner_id);
CREATE INDEX idx_ratings_partner_type ON ratings(partner_id, rating_type);
CREATE INDEX idx_ratings_type ON ratings(rating_type);

-- Feedback
CREATE INDEX idx_feedback_partner ON partner_feedback(partner_id);

-- --- 10. FUNCTIONS & VIEWS (AP 23 Architecture Refactoring) ---

/*
  Funktion: get_department_subtree
  Zweck: Liefert rekursiv alle Abteilungs-IDs unterhalb der gegebenen Root-IDs.
  Parameter: root_ids INT[] (Array von Abteilungs-IDs)
  Rückgabe: Tabelle mit einer Spalte (id)
*/
CREATE OR REPLACE FUNCTION get_department_subtree(root_ids INT[])
RETURNS TABLE(id INT) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE subdeps AS (
        SELECT d.id FROM departments d WHERE d.id = ANY(root_ids)
        UNION ALL
        SELECT d.id FROM departments d JOIN subdeps s ON d.parent_id = s.id
    )
    SELECT s.id FROM subdeps s;
END;
$$ LANGUAGE plpgsql;

/*
  View: view_ratings_extended
  Zweck: Flache Sicht auf Bewertungen inkl. Kontext (Abteilung, Manager, Kategorie)
  Ersetzt komplexe Joins im PHP-Code.
*/
CREATE OR REPLACE VIEW view_ratings_extended AS
SELECT 
    r.id AS rating_id,
    r.partner_id,
    r.participant_id, 
    r.score,
    r.comment,
    r.rating_type,
    p.survey_id,
    p.department_id,
    p.is_manager,
    c.id AS criterion_id,
    c.category,
    c.name AS criterion_name
FROM ratings r
JOIN participants p ON r.participant_id = p.id
JOIN criteria c ON r.criterion_id = c.id;

/*
  Funktion: calculate_partner_bilanz (AP 33 / AP 34 Update)
  Zweck: Zentrale Berechnung des Partner-Scores nach Modell V2.3 (Lineares Modell / Continuous Net Value)
  Änderung V2.3: Keine Rundung mehr bei Performance. Abweichung vom Mittelwert (3.0) wird berechnet.
*/
CREATE OR REPLACE FUNCTION calculate_partner_bilanz(
    p_survey_ids INT[],
    p_dept_ids INT[],
    p_manager_filter TEXT,
    p_min_answers INT,
    p_exclude_ids INT[] DEFAULT '{}'
)
RETURNS TABLE (
    partner_id INT,
    partner_name VARCHAR,
    score NUMERIC,
    score_positive NUMERIC,
    score_negative NUMERIC,
    count_positive INT,
    count_negative INT,
    awareness_pct INT,
    max_divergence NUMERIC,
    bias NUMERIC,
    has_action_item INT,
    total_answers INT,
    num_assessors_mgr INT,
    num_assessors_team INT,
    nps_score INT,
    nps_promoter_pct INT,
    nps_passive_pct INT,
    nps_detractor_pct INT,
    comment_count INT,
    global_participant_count INT,
    logo_file VARCHAR,
    sortgroup INT
) AS $$
BEGIN
    RETURN QUERY
    WITH
    -- 1. Relevante Teilnehmer filtern
    relevant_participants AS (
        SELECT p.id, p.is_manager
        FROM participants p
        WHERE p.survey_id = ANY(p_survey_ids)
          AND p.department_id IN (SELECT id FROM get_department_subtree(p_dept_ids))
          AND p.id != ALL(p_exclude_ids)
          AND (
              p_manager_filter = 'alle'
              OR (p_manager_filter = 'nur_manager' AND p.is_manager = TRUE)
              OR (p_manager_filter = 'nur_nicht_manager' AND p.is_manager = FALSE)
          )
    ),

    -- 2. Wichtigkeit pro Kriterium (Separat berechnet!)
    avg_importance AS (
        SELECT 
            r.criterion_id,
            AVG(r.score) as val
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        WHERE r.rating_type = 'importance'
        GROUP BY r.criterion_id
    ),

    -- 3. Performance pro Partner & Kriterium
    partner_performance AS (
        SELECT 
            r.partner_id,
            r.criterion_id,
            -- Gewichteter Durchschnitt: Sum(Score * Freq) / Sum(Freq)
            (SUM(r.score * COALESCE(pf.interaction_frequency, 1))::numeric / 
             NULLIF(SUM(COALESCE(pf.interaction_frequency, 1)), 0)) as val,
            
            -- Hilfswerte
            AVG(CASE WHEN rp.is_manager THEN r.score END) as val_mgr,
            AVG(CASE WHEN NOT rp.is_manager THEN r.score END) as val_team,
            COUNT(CASE WHEN r.comment IS NOT NULL AND trim(r.comment) <> '' THEN 1 END) as comment_cnt

        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
        WHERE r.rating_type = 'performance' 
          AND r.score IS NOT NULL 
        GROUP BY r.partner_id, r.criterion_id
    ),
    
    -- 4. Zusammenführung & Faktoren (Join via Criterion ID)
    impacts AS (
        SELECT
            pp.partner_id,
            pp.criterion_id,
            pp.comment_cnt,
            pp.val_mgr,
            pp.val_team,
            
            -- Wichtigkeit (Hebel): Bleibt Stufenmodell (0, 2, 4, 7, 12)
            CASE ROUND(COALESCE(ai.val, 0)) 
                WHEN 5 THEN 12 WHEN 4 THEN 7 WHEN 3 THEN 4 WHEN 2 THEN 2 ELSE 0 
            END as f_imp,
            
            -- Performance (Wert): LINEARES MODELL V2.3
            -- Berechnung der Abweichung vom Neutralwert 3.0
            -- Beispiel: Note 3.5 -> +0.5 | Note 2.33 -> -0.67
            (COALESCE(pp.val, 3.0) - 3.0) as f_perf
            
        FROM partner_performance pp
        LEFT JOIN avg_importance ai ON pp.criterion_id = ai.criterion_id
    ),

    -- 5. Bilanzierung
    partner_bilanz AS (
        SELECT
            i.partner_id,
            SUM(CASE WHEN (i.f_imp * i.f_perf) > 0 THEN (i.f_imp * i.f_perf) ELSE 0 END) as score_pos,
            SUM(CASE WHEN i.f_imp > 0 AND i.f_perf <= 0 THEN (i.f_imp * i.f_perf) ELSE 0 END) as score_neg,
            COUNT(CASE WHEN (i.f_imp * i.f_perf) > 0 THEN 1 END) as count_pos,
            COUNT(CASE WHEN i.f_imp > 0 AND i.f_perf <= 0 THEN 1 END) as count_neg,
            MAX(ABS(COALESCE(i.val_mgr, 0) - COALESCE(i.val_team, 0))) as max_div,
            -- Systematischer Manager/Team-Bias (Ø gerichtete Abweichung über alle Kriterien)
            AVG(COALESCE(i.val_mgr, 0) - COALESCE(i.val_team, 0)) FILTER (WHERE i.val_mgr IS NOT NULL AND i.val_team IS NOT NULL) as bias,

            -- Action Item Logik angepasst an lineares Modell:
            -- f_perf <= -0.8 entspricht einer Note <= 2.2 (Handlungsbedarf)
            MAX(CASE WHEN i.f_imp >= 7 AND i.f_perf <= -0.8 THEN 1 ELSE 0 END) as has_action,
            
            SUM(i.comment_cnt) as total_spec_comments
        FROM impacts i
        GROUP BY i.partner_id
    ),

    -- 6. Metadaten
    partner_meta AS (
        SELECT
            r.partner_id,
            -- Nur echte Assessoren zählen: hat Score ODER hat Feedback (Geister-Bewertungen ausschließen)
            COUNT(DISTINCT r.participant_id) FILTER (WHERE r.score IS NOT NULL OR pf.participant_id IS NOT NULL) as num_assessors,
            COUNT(DISTINCT r.participant_id) FILTER (WHERE rp.is_manager AND (r.score IS NOT NULL OR pf.participant_id IS NOT NULL)) as num_assessors_mgr,
            COUNT(DISTINCT r.participant_id) FILTER (WHERE NOT rp.is_manager AND (r.score IS NOT NULL OR pf.participant_id IS NOT NULL)) as num_assessors_team,
            ROUND(100.0 * (COUNT(DISTINCT CASE WHEN pf.nps_score >= 7 THEN pf.participant_id END) -
                           COUNT(DISTINCT CASE WHEN pf.nps_score <= 4 THEN pf.participant_id END)) /
                           NULLIF(COUNT(DISTINCT CASE WHEN pf.nps_score IS NOT NULL THEN pf.participant_id END), 0), 0) as nps,
            ROUND(100.0 * COUNT(DISTINCT CASE WHEN pf.nps_score >= 7 THEN pf.participant_id END) /
                           NULLIF(COUNT(DISTINCT CASE WHEN pf.nps_score IS NOT NULL THEN pf.participant_id END), 0), 0) as nps_promoter_pct,
            ROUND(100.0 * COUNT(DISTINCT CASE WHEN pf.nps_score >= 5 AND pf.nps_score <= 6 THEN pf.participant_id END) /
                           NULLIF(COUNT(DISTINCT CASE WHEN pf.nps_score IS NOT NULL THEN pf.participant_id END), 0), 0) as nps_passive_pct,
            ROUND(100.0 * COUNT(DISTINCT CASE WHEN pf.nps_score <= 4 THEN pf.participant_id END) /
                           NULLIF(COUNT(DISTINCT CASE WHEN pf.nps_score IS NOT NULL THEN pf.participant_id END), 0), 0) as nps_detractor_pct,
            COUNT(DISTINCT CASE WHEN pf.general_comment IS NOT NULL AND trim(pf.general_comment) <> '' THEN pf.participant_id END) as cnt_gen_comments,
            ROUND(100.0 * COUNT(CASE WHEN r.rating_type='performance' AND r.score IS NOT NULL THEN 1 END) /
                          NULLIF(COUNT(DISTINCT r.participant_id) * (SELECT COUNT(*) FROM criteria), 0), 0) as awareness
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
        WHERE r.rating_type = 'performance'
        GROUP BY r.partner_id
    ),
    
    global_total AS (
        SELECT COUNT(id) as cnt FROM relevant_participants
    )

    -- Final Select
    SELECT
        p.id,
        p.name,
        (COALESCE(pb.score_pos, 0) + COALESCE(pb.score_neg, 0))::numeric as score,
        COALESCE(pb.score_pos, 0)::numeric,
        COALESCE(pb.score_neg, 0)::numeric,
        COALESCE(pb.count_pos, 0)::int,
        COALESCE(pb.count_neg, 0)::int,
        COALESCE(pm.awareness, 0)::int,
        COALESCE(pb.max_div, 0)::numeric,
        COALESCE(pb.bias, 0)::numeric,
        COALESCE(pb.has_action, 0)::int,
        COALESCE(pm.num_assessors, 0)::int,
        COALESCE(pm.num_assessors_mgr, 0)::int,
        COALESCE(pm.num_assessors_team, 0)::int,
        COALESCE(pm.nps, 0)::int,
        COALESCE(pm.nps_promoter_pct, 0)::int,
        COALESCE(pm.nps_passive_pct, 0)::int,
        COALESCE(pm.nps_detractor_pct, 0)::int,
        (COALESCE(pb.total_spec_comments, 0) + COALESCE(pm.cnt_gen_comments, 0))::int,
        (SELECT cnt FROM global_total)::int,
        p.logo_file,
        p.sortgroup
    FROM partners p
    JOIN partner_meta pm ON p.id = pm.partner_id
    LEFT JOIN partner_bilanz pb ON p.id = pb.partner_id
    WHERE pm.num_assessors >= p_min_answers
    ORDER BY (COALESCE(pb.score_pos, 0) + COALESCE(pb.score_neg, 0)) DESC;
END;
$$ LANGUAGE plpgsql;


/* Funktion: get_partner_matrix_details (AP 36 / AP 40 Fix)
  Zweck: Liefert die Punkte für die IPA-Matrix.
  WICHTIG: Nutzt Frequenz-Gewichtung für Performance, damit Matrix und Score konsistent sind.
  Skala: 1-5 (für die Grafik), nicht Netto-Wert.
  AP 40: Sortierung nach sort_order statt name
*/
CREATE OR REPLACE FUNCTION get_partner_matrix_details(
    p_partner_id INT,
    p_survey_ids INT[],
    p_dept_ids INT[],
    p_manager_filter TEXT,
    p_exclude_ids INT[] DEFAULT '{}'
)
RETURNS TABLE (
    name VARCHAR,
    imp NUMERIC,
    perf NUMERIC,
    perf_mgr NUMERIC,
    perf_team NUMERIC,
    comments JSON
) AS $$
BEGIN
    RETURN QUERY
    WITH relevant_participants AS (
        SELECT p.id, p.is_manager
        FROM participants p
        WHERE p.survey_id = ANY(p_survey_ids)
          AND p.department_id IN (SELECT id FROM get_department_subtree(p_dept_ids))
          AND p.id != ALL(p_exclude_ids)
          AND (
              p_manager_filter = 'alle'
              OR (p_manager_filter = 'nur_manager' AND p.is_manager = TRUE)
              OR (p_manager_filter = 'nur_nicht_manager' AND p.is_manager = FALSE)
          )
    ),
    -- Performance: Gewichtung mit Frequenz!
    perf_data AS (
        SELECT 
            r.criterion_id,
            -- Formel: Sum(Score * Freq) / Sum(Freq)
            (SUM(r.score * COALESCE(pf.interaction_frequency, 1))::numeric / 
             NULLIF(SUM(COALESCE(pf.interaction_frequency, 1)), 0)) as val_weighted,
            -- Splits (Ungewichtet für Vergleich)
            AVG(CASE WHEN rp.is_manager THEN r.score END) as val_mgr,
            AVG(CASE WHEN NOT rp.is_manager THEN r.score END) as val_team,
            -- Kommentare
            JSON_AGG(r.comment) FILTER (WHERE r.comment IS NOT NULL AND trim(r.comment) <> '') as comment_list
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
        WHERE r.partner_id = p_partner_id AND r.rating_type = 'performance'
          AND r.score IS NOT NULL
        GROUP BY r.criterion_id
    ),
    -- Importance: Einfacher Durchschnitt
    imp_data AS (
        SELECT 
            r.criterion_id,
            AVG(r.score) as val_imp
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        WHERE r.rating_type = 'importance'
        GROUP BY r.criterion_id
    )
    SELECT
        c.name,
        i.val_imp           as imp,        -- ungerundet (Frontend rundet bei Anzeige)
        p.val_weighted      as perf,       -- ungerundet (Frontend rundet bei Anzeige)
        ROUND(p.val_mgr, 1) as perf_mgr,
        ROUND(p.val_team, 1) as perf_team,
        p.comment_list as comments
    FROM perf_data p
    JOIN imp_data i ON p.criterion_id = i.criterion_id
    JOIN criteria c ON p.criterion_id = c.id
    ORDER BY c.sort_order, c.id;
END;
$$ LANGUAGE plpgsql;

/* Funktion: get_partner_structure_stats (AP 36)
  Zweck: Liefert die "Erklär-Tabelle" (Wer hat bewertet? Wie oft? Welche Note?)
*/
CREATE OR REPLACE FUNCTION get_partner_structure_stats(
    p_partner_id INT,
    p_survey_ids INT[],
    p_dept_ids INT[],
    p_manager_filter TEXT,
    p_exclude_ids INT[] DEFAULT '{}'
)
RETURNS TABLE (
    role TEXT,
    headcount INT,
    avg_score NUMERIC,
    avg_freq NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    WITH base_data AS (
        SELECT
            rp.is_manager,
            r.score,
            COALESCE(pf.interaction_frequency, 1) as freq,
            rp.id as pid
        FROM ratings r
        JOIN participants rp ON r.participant_id = rp.id
        LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
        WHERE r.partner_id = p_partner_id
          AND r.rating_type = 'performance'
          AND rp.survey_id = ANY(p_survey_ids)
          AND rp.department_id IN (SELECT id FROM get_department_subtree(p_dept_ids))
          AND rp.id != ALL(p_exclude_ids)
          AND (
              p_manager_filter = 'alle'
              OR (p_manager_filter = 'nur_manager' AND rp.is_manager = TRUE)
              OR (p_manager_filter = 'nur_nicht_manager' AND rp.is_manager = FALSE)
          )
    )
    -- Zeile 1: Manager
    SELECT 
        'Manager'::text as role,
        COUNT(DISTINCT pid)::int as headcount,
        ROUND(AVG(score), 1) as avg_score,
        ROUND(AVG(freq), 1) as avg_freq
    FROM base_data WHERE is_manager = TRUE
    
    UNION ALL
    
    -- Zeile 2: Team
    SELECT 
        'Team'::text as role,
        COUNT(DISTINCT pid)::int as headcount,
        ROUND(AVG(score), 1) as avg_score,
        ROUND(AVG(freq), 1) as avg_freq
    FROM base_data WHERE is_manager = FALSE
    
    UNION ALL
    
    -- Zeile 3: Gesamt (Gewichtet!)
    SELECT 
        'Gesamt (Gewichtet)'::text as role,
        COUNT(DISTINCT pid)::int as headcount,
        -- Hier zeigen wir den gewichteten Score, der auch im Balken landet
        ROUND(SUM(score * freq) / NULLIF(SUM(freq), 0), 1) as avg_score,
        ROUND(AVG(freq), 1) as avg_freq
    FROM base_data;
END;
$$ LANGUAGE plpgsql;


/* Funktion: get_area_distribution (AP 56)
   Zweck: Bereichsverteilung der Teilnehmer pro Partner.
   Segmente = Departments mit display_order IS NOT NULL.
   Zählt disjunkt: Jeder Teilnehmer wird nur dem spezifischsten Segment zugeordnet.
   Beispiel: Teilnehmer in SLED-NW zählt für SLED, nicht für Public.
*/
CREATE OR REPLACE FUNCTION get_area_distribution(
    p_survey_ids INT[],
    p_dept_ids INT[],
    p_manager_filter TEXT,
    p_exclude_ids INT[] DEFAULT '{}'
)
RETURNS TABLE (
    partner_id INT,
    partner_name VARCHAR,
    segment_id INT,
    segment_name VARCHAR,
    display_order INT,
    participant_count BIGINT
) AS $$
BEGIN
    -- JIT deaktivieren: Bei wenigen Departments + rekursiven Subtree-Aufrufen
    -- ist die JIT-Kompilierzeit (~770ms) >> Ausführungszeit (~10ms)
    SET LOCAL jit = off;
    RETURN QUERY
    WITH
    relevant_participants AS (
        SELECT p.id, p.department_id
        FROM participants p
        WHERE p.survey_id = ANY(p_survey_ids)
          AND p.department_id IN (SELECT id FROM get_department_subtree(p_dept_ids))
          AND p.id != ALL(p_exclude_ids)
          AND (
              p_manager_filter = 'alle'
              OR (p_manager_filter = 'nur_manager' AND p.is_manager = TRUE)
              OR (p_manager_filter = 'nur_nicht_manager' AND p.is_manager = FALSE)
          )
    ),
    segments AS (
        SELECT d.id, d.name, d.display_order
        FROM departments d
        WHERE d.display_order IS NOT NULL
        ORDER BY d.display_order
    ),
    -- Exklusive Dept-IDs pro Segment (Subtree MINUS Kind-Segment-Subtrees)
    segment_exclusive_depts AS (
        SELECT s.id AS segment_id,
               gds.id AS dept_id
        FROM segments s
        CROSS JOIN LATERAL (
            SELECT sub.id FROM get_department_subtree(ARRAY[s.id]) sub
        ) gds
        WHERE NOT EXISTS (
            SELECT 1 FROM segments child_seg
            WHERE child_seg.id != s.id
              AND child_seg.id IN (SELECT sub2.id FROM get_department_subtree(ARRAY[s.id]) sub2)
              AND gds.id IN (SELECT sub3.id FROM get_department_subtree(ARRAY[child_seg.id]) sub3)
        )
    ),
    partner_participants AS (
        SELECT DISTINCT r.partner_id, r.participant_id, rp.department_id
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
        WHERE r.rating_type = 'performance'
          AND (r.score IS NOT NULL OR pf.participant_id IS NOT NULL)
    )
    SELECT
        pa.id::int,
        pa.name::varchar,
        s.id::int,
        s.name::varchar,
        s.display_order::int,
        COUNT(pp.participant_id)::bigint
    FROM partners pa
    CROSS JOIN segments s
    LEFT JOIN partner_participants pp
        ON pp.partner_id = pa.id
        AND pp.department_id IN (SELECT sed.dept_id FROM segment_exclusive_depts sed WHERE sed.segment_id = s.id)
    WHERE pa.active = TRUE
      AND EXISTS (SELECT 1 FROM partner_participants pp2 WHERE pp2.partner_id = pa.id)
    GROUP BY pa.id, pa.name, s.id, s.name, s.display_order
    ORDER BY pa.name, s.display_order;
END;
$$ LANGUAGE plpgsql;


/* Funktion: export_raw_data (AP 60)
   Zweck: Denormalisierter Rohdaten-Export für Excel-Pivot-Analyse.
   Eine Zeile pro Teilnehmer × Partner × Kriterium.
   Importance als Mittelwert denormalisiert, Performance gewichtet berechnet.
   Filter identisch mit calculate_partner_bilanz + optionaler Partner-Filter.
*/
CREATE OR REPLACE FUNCTION export_raw_data(
    p_survey_ids INT[],
    p_dept_ids INT[],
    p_manager_filter TEXT,
    p_min_answers INT,
    p_exclude_ids INT[] DEFAULT '{}',
    p_partner_ids INT[] DEFAULT '{}'
)
RETURNS TABLE (
    teilnehmer_id INT,
    abteilung VARCHAR,
    rolle_manager BOOLEAN,
    partner VARCHAR,
    partnergruppe INT,
    kriterium VARCHAR,
    kriterium_nr INT,
    performance_rohwert INT,
    interaktionshaeufigkeit INT,
    performance_x_haeufigkeit INT,
    importance_mittelwert NUMERIC,
    importance_faktor INT,
    impact NUMERIC,
    nps_wert INT,
    kommentar_kriterium TEXT,
    kommentar_partner TEXT
) AS $$
BEGIN
    RETURN QUERY
    WITH
    relevant_participants AS (
        SELECT p.id, p.is_manager, p.department_id
        FROM participants p
        WHERE p.survey_id = ANY(p_survey_ids)
          AND p.department_id IN (SELECT id FROM get_department_subtree(p_dept_ids))
          AND p.id != ALL(p_exclude_ids)
          AND (
              p_manager_filter = 'alle'
              OR (p_manager_filter = 'nur_manager' AND p.is_manager = TRUE)
              OR (p_manager_filter = 'nur_nicht_manager' AND p.is_manager = FALSE)
          )
    ),
    avg_importance AS (
        SELECT
            r.criterion_id,
            ROUND(AVG(r.score)::numeric, 2) as avg_imp,
            CASE ROUND(AVG(r.score))
                WHEN 5 THEN 12 WHEN 4 THEN 7 WHEN 3 THEN 4 WHEN 2 THEN 2 ELSE 0
            END as imp_factor
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        WHERE r.rating_type = 'importance'
        GROUP BY r.criterion_id
    ),
    eligible_partners AS (
        SELECT r.partner_id
        FROM ratings r
        JOIN relevant_participants rp ON r.participant_id = rp.id
        LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
        WHERE r.rating_type = 'performance'
          AND (r.score IS NOT NULL OR pf.participant_id IS NOT NULL)
        GROUP BY r.partner_id
        HAVING COUNT(DISTINCT r.participant_id) >= p_min_answers
    )
    SELECT
        r.participant_id::int,
        d.name::varchar,
        rp.is_manager,
        pa.name::varchar,
        pa.sortgroup::int,
        c.name::varchar,
        c.sort_order::int,
        r.score::int,
        pf.interaction_frequency::int,
        (CASE WHEN r.score IS NOT NULL AND pf.interaction_frequency IS NOT NULL
              THEN r.score * pf.interaction_frequency
              ELSE NULL END)::int,
        ai.avg_imp,
        ai.imp_factor::int,
        (CASE WHEN r.score IS NOT NULL AND ai.imp_factor IS NOT NULL
              THEN ROUND((r.score - 3.0) * ai.imp_factor, 2)
              ELSE NULL END)::numeric,
        pf.nps_score::int,
        r.comment::text,
        pf.general_comment::text
    FROM ratings r
    JOIN relevant_participants rp ON r.participant_id = rp.id
    JOIN departments d ON rp.department_id = d.id
    JOIN partners pa ON r.partner_id = pa.id
    JOIN criteria c ON r.criterion_id = c.id
    LEFT JOIN avg_importance ai ON r.criterion_id = ai.criterion_id
    LEFT JOIN partner_feedback pf ON r.participant_id = pf.participant_id AND r.partner_id = pf.partner_id
    JOIN eligible_partners ep ON r.partner_id = ep.partner_id
    WHERE r.rating_type = 'performance'
      AND (ARRAY_LENGTH(p_partner_ids, 1) IS NULL OR r.partner_id = ANY(p_partner_ids))
    ORDER BY pa.name, c.sort_order, r.participant_id;
END;
$$ LANGUAGE plpgsql;


/* View: view_survey_fraud (AP 50, überarbeitet AP 61)
   Zweck: Fraud-Indikatoren pro Teilnehmer für Anomalie-Erkennung.
   Erkennt: IP-Duplikate (gleiche IP + gleiche Abteilung), Häufung identischer Bewertungen (≥80% gleicher Score),
            Systematischer Bias (Ø < 2.5 über ≥3 Partner, <10% Scores ≥4).
   IP-Duplikate: Nur innerhalb derselben Abteilung — verschiedene Abteilungen von derselben IP sind Infrastruktur-Artefakte (Büro/VPN), kein Fraud-Signal.
   mode_score: Der am häufigsten vergebene Score-Wert (Score 3 = harmlos, da neutraler Effekt im Scoring-Modell).
   Schweregrad: 4 = Systematischer Bias, 3 = IP + Muster (Score≠3), 2 = nur IP (gleiche Abt.), 1 = Häufung (inkl. Score 3), 0 = unauffällig.
*/
CREATE OR REPLACE VIEW view_survey_fraud AS
WITH
ip_stats AS (
    SELECT
        p.id AS participant_id,
        COUNT(*) OVER (PARTITION BY p.survey_id, p.ip_hash, p.department_id) AS ip_submit_count
    FROM participants p
    WHERE p.ip_hash IS NOT NULL
),
rating_score_counts AS (
    SELECT
        r.participant_id,
        r.score,
        COUNT(*) AS cnt
    FROM ratings r
    WHERE r.rating_type = 'performance' AND r.score IS NOT NULL
    GROUP BY r.participant_id, r.score
),
rating_mode AS (
    SELECT DISTINCT ON (participant_id)
        participant_id,
        score AS mode_score,
        cnt AS mode_count
    FROM rating_score_counts
    ORDER BY participant_id, cnt DESC, score DESC
),
rating_patterns AS (
    SELECT
        rsc.participant_id,
        SUM(rsc.cnt) AS total_perf_ratings,
        rm.mode_score,
        ROUND(100.0 * rm.mode_count / NULLIF(SUM(rsc.cnt), 0), 0) AS straightline_pct,
        ROUND(SUM(rsc.score * rsc.cnt)::numeric / NULLIF(SUM(rsc.cnt), 0), 2) AS avg_score
    FROM rating_score_counts rsc
    JOIN rating_mode rm ON rsc.participant_id = rm.participant_id
    GROUP BY rsc.participant_id, rm.mode_score, rm.mode_count
),
bias_detection AS (
    SELECT
        r.participant_id,
        COUNT(DISTINCT r.partner_id) AS partner_count,
        ROUND(AVG(r.score)::numeric, 2) AS bias_avg,
        ROUND(COUNT(CASE WHEN r.score >= 4 THEN 1 END)::numeric / NULLIF(COUNT(*)::numeric, 0) * 100, 1) AS pct_high
    FROM ratings r
    WHERE r.rating_type = 'performance' AND r.score > 0
    GROUP BY r.participant_id
    HAVING COUNT(DISTINCT r.partner_id) >= 3
       AND AVG(r.score) < 2.5
       AND COUNT(CASE WHEN r.score >= 4 THEN 1 END)::numeric / NULLIF(COUNT(*)::numeric, 0) < 0.10
)
SELECT
    p.id AS participant_id,
    p.survey_id,
    s.name AS survey_name,
    p.department_id,
    d.name AS department_name,
    p.is_manager,
    p.ip_hash,
    p.created_at,
    COALESCE(ips.ip_submit_count, 0) AS ip_submit_count,
    COALESCE(ips.ip_submit_count > 1, FALSE) AS is_ip_duplicate,
    COALESCE(rp.total_perf_ratings, 0) AS total_perf_ratings,
    COALESCE(rp.mode_score, 0) AS mode_score,
    COALESCE(rp.straightline_pct, 0) AS straightline_pct,
    COALESCE(rp.straightline_pct >= 80, FALSE) AS is_straightliner,
    COALESCE(rp.avg_score, 0) AS avg_score,
    bd.participant_id IS NOT NULL AS is_bias,
    COALESCE(bd.partner_count, 0) AS bias_partner_count,
    COALESCE(bd.pct_high, 0) AS bias_pct_high,
    CASE
        WHEN bd.participant_id IS NOT NULL THEN 4
        WHEN COALESCE(ips.ip_submit_count > 1, FALSE)
             AND COALESCE(rp.straightline_pct >= 80, FALSE)
             AND COALESCE(rp.mode_score, 3) != 3
            THEN 3
        WHEN COALESCE(ips.ip_submit_count > 1, FALSE) THEN 2
        WHEN COALESCE(rp.straightline_pct >= 80, FALSE) THEN 1
        ELSE 0
    END AS severity
FROM participants p
JOIN surveys s ON p.survey_id = s.id
JOIN departments d ON p.department_id = d.id
LEFT JOIN ip_stats ips ON p.id = ips.participant_id
LEFT JOIN rating_patterns rp ON p.id = rp.participant_id
LEFT JOIN bias_detection bd ON p.id = bd.participant_id;