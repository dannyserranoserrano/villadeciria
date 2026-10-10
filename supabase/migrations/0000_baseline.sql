--
-- PostgreSQL database dump
--


-- Dumped from database version 17.11
-- Dumped by pg_dump version 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
begin
  insert into public.profiles (id, name, surname, city)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    coalesce(new.raw_user_meta_data->>'surname', ''),
    coalesce(new.raw_user_meta_data->>'city', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;


--
-- Name: is_admin(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.profiles where id = auth.uid() and role >= 1);
$$;


--
-- Name: is_owner(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_owner() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 2);
$$;


--
-- Name: public_stats(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.public_stats() RETURNS json
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select json_build_object(
    'events', (select count(*) from public.events),
    'photos', (select count(*) from public.site_gallery),
    'users',  (select count(*) from public.profiles)
  );
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activities (
    id integer NOT NULL,
    name text NOT NULL,
    pay text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT activities_pay_check CHECK ((pay = ANY (ARRAY['Gratis'::text, 'Pago'::text])))
);


--
-- Name: activities_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.activities_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: activities_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.activities_id_seq OWNED BY public.activities.id;


--
-- Name: community_links; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.community_links (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    url text,
    icon text DEFAULT 'ri-whatsapp-line'::text,
    "position" integer DEFAULT 0
);


--
-- Name: community_links_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.community_links_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: community_links_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.community_links_id_seq OWNED BY public.community_links.id;


--
-- Name: content_reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.content_reports (
    id integer NOT NULL,
    image text NOT NULL,
    reason text,
    kind text,
    content_id integer,
    reporter uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved boolean DEFAULT false NOT NULL
);


--
-- Name: content_reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.content_reports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: content_reports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.content_reports_id_seq OWNED BY public.content_reports.id;


--
-- Name: event_images; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.event_images (
    id integer NOT NULL,
    event_id integer NOT NULL,
    image text NOT NULL,
    user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: event_images_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.event_images_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: event_images_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.event_images_id_seq OWNED BY public.event_images.id;


--
-- Name: events; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.events (
    id integer NOT NULL,
    activity_id integer,
    name text NOT NULL,
    description text NOT NULL,
    price numeric(10,2) DEFAULT 0 NOT NULL,
    user_create_id uuid,
    date_activity timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    icon text,
    notified boolean DEFAULT false NOT NULL,
    reminded boolean DEFAULT false NOT NULL,
    payment_method_id integer
);


--
-- Name: events_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.events_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: events_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.events_id_seq OWNED BY public.events.id;


--
-- Name: lottery_entries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lottery_entries (
    id integer NOT NULL,
    offer_id integer NOT NULL,
    user_id uuid,
    name text NOT NULL,
    reference text,
    quantity integer DEFAULT 1 NOT NULL,
    amount numeric(10,2),
    payment_method_id integer,
    paid boolean DEFAULT false NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lottery_entries_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lottery_entries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lottery_entries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lottery_entries_id_seq OWNED BY public.lottery_entries.id;


--
-- Name: lottery_offers; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lottery_offers (
    id integer NOT NULL,
    user_id uuid,
    title text NOT NULL,
    description text,
    price numeric(10,2) DEFAULT 0 NOT NULL,
    deadline date,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: lottery_offers_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.lottery_offers_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: lottery_offers_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.lottery_offers_id_seq OWNED BY public.lottery_offers.id;


--
-- Name: messages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.messages (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    content text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT messages_content_check CHECK (((char_length(content) >= 1) AND (char_length(content) <= 1000)))
);


--
-- Name: messages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.messages ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.messages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: newsletter_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.newsletter_subscriptions (
    user_id uuid NOT NULL,
    email text NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    event_notices boolean DEFAULT true NOT NULL,
    new_activities boolean DEFAULT true NOT NULL,
    new_gallery boolean DEFAULT true NOT NULL,
    reminders boolean DEFAULT true NOT NULL
);


--
-- Name: payment_methods; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.payment_methods (
    id integer NOT NULL,
    name text NOT NULL,
    type text DEFAULT 'otro'::text,
    details text,
    active boolean DEFAULT true NOT NULL,
    "position" integer DEFAULT 0
);


--
-- Name: payment_methods_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.payment_methods_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: payment_methods_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.payment_methods_id_seq OWNED BY public.payment_methods.id;


--
-- Name: poll_votes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.poll_votes (
    id bigint NOT NULL,
    poll_id bigint NOT NULL,
    user_id uuid NOT NULL,
    option_index integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: poll_votes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.poll_votes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.poll_votes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: polls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.polls (
    id bigint NOT NULL,
    question text NOT NULL,
    options jsonb NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: polls_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.polls ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.polls_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    name text DEFAULT ''::text NOT NULL,
    surname text DEFAULT ''::text NOT NULL,
    city text DEFAULT ''::text NOT NULL,
    role integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: push_subscriptions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.push_subscriptions (
    id integer NOT NULL,
    user_id uuid NOT NULL,
    subscription jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: push_subscriptions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.push_subscriptions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: push_subscriptions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.push_subscriptions_id_seq OWNED BY public.push_subscriptions.id;


--
-- Name: reserves; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reserves (
    id integer NOT NULL,
    event_id integer NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: reserves_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reserves_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reserves_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reserves_id_seq OWNED BY public.reserves.id;


--
-- Name: site_activities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_activities (
    id integer NOT NULL,
    name text,
    description text,
    type text,
    difficulty text,
    season text,
    image text,
    "position" integer DEFAULT 0,
    notified boolean DEFAULT false NOT NULL
);


--
-- Name: site_festivities; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_festivities (
    id integer NOT NULL,
    name text,
    description text,
    place text,
    date text,
    type text,
    image text,
    "position" integer DEFAULT 0
);


--
-- Name: site_gallery; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_gallery (
    id integer NOT NULL,
    category text NOT NULL,
    group_title text,
    image text NOT NULL,
    "position" integer DEFAULT 0
);


--
-- Name: site_gallery_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_gallery_categories (
    key text NOT NULL,
    title text NOT NULL,
    description text,
    cover_image text,
    "position" integer DEFAULT 0,
    notified boolean DEFAULT false NOT NULL
);


--
-- Name: site_gallery_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.site_gallery_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: site_gallery_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.site_gallery_id_seq OWNED BY public.site_gallery.id;


--
-- Name: site_gallery_subcategories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_gallery_subcategories (
    id integer NOT NULL,
    category text NOT NULL,
    title text NOT NULL,
    "position" integer DEFAULT 0,
    cover_image text
);


--
-- Name: site_gallery_subcategories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.site_gallery_subcategories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: site_gallery_subcategories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.site_gallery_subcategories_id_seq OWNED BY public.site_gallery_subcategories.id;


--
-- Name: site_info; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_info (
    key text NOT NULL,
    title text,
    image text,
    description text
);


--
-- Name: site_legal; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_legal (
    key text NOT NULL,
    title text,
    description text
);


--
-- Name: site_places; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_places (
    id integer NOT NULL,
    name text NOT NULL,
    description text,
    icon text,
    tags text[] DEFAULT '{}'::text[],
    coords text,
    image text,
    service_contact text,
    featured boolean DEFAULT false,
    "position" integer DEFAULT 0
);


--
-- Name: site_videos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.site_videos (
    id integer NOT NULL,
    youtube_id text NOT NULL,
    title text,
    "position" integer DEFAULT 0
);


--
-- Name: site_videos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.site_videos_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: site_videos_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.site_videos_id_seq OWNED BY public.site_videos.id;


--
-- Name: world_neighbors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.world_neighbors (
    id bigint NOT NULL,
    user_id uuid NOT NULL,
    name text NOT NULL,
    city text,
    country text NOT NULL,
    message text,
    lat double precision,
    lng double precision,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: world_neighbors_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.world_neighbors ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.world_neighbors_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: activities id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities ALTER COLUMN id SET DEFAULT nextval('public.activities_id_seq'::regclass);


--
-- Name: community_links id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_links ALTER COLUMN id SET DEFAULT nextval('public.community_links_id_seq'::regclass);


--
-- Name: content_reports id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports ALTER COLUMN id SET DEFAULT nextval('public.content_reports_id_seq'::regclass);


--
-- Name: event_images id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_images ALTER COLUMN id SET DEFAULT nextval('public.event_images_id_seq'::regclass);


--
-- Name: events id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events ALTER COLUMN id SET DEFAULT nextval('public.events_id_seq'::regclass);


--
-- Name: lottery_entries id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_entries ALTER COLUMN id SET DEFAULT nextval('public.lottery_entries_id_seq'::regclass);


--
-- Name: lottery_offers id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_offers ALTER COLUMN id SET DEFAULT nextval('public.lottery_offers_id_seq'::regclass);


--
-- Name: payment_methods id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_methods ALTER COLUMN id SET DEFAULT nextval('public.payment_methods_id_seq'::regclass);


--
-- Name: push_subscriptions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions ALTER COLUMN id SET DEFAULT nextval('public.push_subscriptions_id_seq'::regclass);


--
-- Name: reserves id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserves ALTER COLUMN id SET DEFAULT nextval('public.reserves_id_seq'::regclass);


--
-- Name: site_gallery id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_gallery ALTER COLUMN id SET DEFAULT nextval('public.site_gallery_id_seq'::regclass);


--
-- Name: site_gallery_subcategories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_gallery_subcategories ALTER COLUMN id SET DEFAULT nextval('public.site_gallery_subcategories_id_seq'::regclass);


--
-- Name: site_videos id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_videos ALTER COLUMN id SET DEFAULT nextval('public.site_videos_id_seq'::regclass);


--
-- Name: activities activities_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_name_key UNIQUE (name);


--
-- Name: activities activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activities
    ADD CONSTRAINT activities_pkey PRIMARY KEY (id);


--
-- Name: community_links community_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.community_links
    ADD CONSTRAINT community_links_pkey PRIMARY KEY (id);


--
-- Name: content_reports content_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports
    ADD CONSTRAINT content_reports_pkey PRIMARY KEY (id);


--
-- Name: event_images event_images_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_images
    ADD CONSTRAINT event_images_pkey PRIMARY KEY (id);


--
-- Name: events events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_pkey PRIMARY KEY (id);


--
-- Name: lottery_entries lottery_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_entries
    ADD CONSTRAINT lottery_entries_pkey PRIMARY KEY (id);


--
-- Name: lottery_offers lottery_offers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_offers
    ADD CONSTRAINT lottery_offers_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id);


--
-- Name: newsletter_subscriptions newsletter_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscriptions
    ADD CONSTRAINT newsletter_subscriptions_pkey PRIMARY KEY (user_id);


--
-- Name: payment_methods payment_methods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.payment_methods
    ADD CONSTRAINT payment_methods_pkey PRIMARY KEY (id);


--
-- Name: poll_votes poll_votes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_pkey PRIMARY KEY (id);


--
-- Name: poll_votes poll_votes_poll_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_poll_id_user_id_key UNIQUE (poll_id, user_id);


--
-- Name: polls polls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: push_subscriptions push_subscriptions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_pkey PRIMARY KEY (id);


--
-- Name: push_subscriptions push_subscriptions_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_key UNIQUE (user_id);


--
-- Name: reserves reserves_event_id_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_event_id_user_id_key UNIQUE (event_id, user_id);


--
-- Name: reserves reserves_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_pkey PRIMARY KEY (id);


--
-- Name: site_activities site_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_activities
    ADD CONSTRAINT site_activities_pkey PRIMARY KEY (id);


--
-- Name: site_festivities site_festivities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_festivities
    ADD CONSTRAINT site_festivities_pkey PRIMARY KEY (id);


--
-- Name: site_gallery_categories site_gallery_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_gallery_categories
    ADD CONSTRAINT site_gallery_categories_pkey PRIMARY KEY (key);


--
-- Name: site_gallery site_gallery_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_gallery
    ADD CONSTRAINT site_gallery_pkey PRIMARY KEY (id);


--
-- Name: site_gallery_subcategories site_gallery_subcategories_category_title_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_gallery_subcategories
    ADD CONSTRAINT site_gallery_subcategories_category_title_key UNIQUE (category, title);


--
-- Name: site_gallery_subcategories site_gallery_subcategories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_gallery_subcategories
    ADD CONSTRAINT site_gallery_subcategories_pkey PRIMARY KEY (id);


--
-- Name: site_info site_info_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_info
    ADD CONSTRAINT site_info_pkey PRIMARY KEY (key);


--
-- Name: site_legal site_legal_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_legal
    ADD CONSTRAINT site_legal_pkey PRIMARY KEY (key);


--
-- Name: site_places site_places_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_places
    ADD CONSTRAINT site_places_pkey PRIMARY KEY (id);


--
-- Name: site_videos site_videos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.site_videos
    ADD CONSTRAINT site_videos_pkey PRIMARY KEY (id);


--
-- Name: world_neighbors world_neighbors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.world_neighbors
    ADD CONSTRAINT world_neighbors_pkey PRIMARY KEY (id);


--
-- Name: idx_activities_notified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activities_notified ON public.site_activities USING btree (notified);


--
-- Name: idx_content_reports_resolved; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_content_reports_resolved ON public.content_reports USING btree (resolved);


--
-- Name: idx_event_images_event; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_event_images_event ON public.event_images USING btree (event_id);


--
-- Name: idx_events_activity; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_activity ON public.events USING btree (activity_id);


--
-- Name: idx_events_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_date ON public.events USING btree (date_activity);


--
-- Name: idx_events_notified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_notified ON public.events USING btree (notified);


--
-- Name: idx_events_reminded; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_events_reminded ON public.events USING btree (reminded);


--
-- Name: idx_gallerycat_notified; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_gallerycat_notified ON public.site_gallery_categories USING btree (notified);


--
-- Name: idx_lottery_entries_offer; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lottery_entries_offer ON public.lottery_entries USING btree (offer_id);


--
-- Name: idx_reserves_event; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reserves_event ON public.reserves USING btree (event_id);


--
-- Name: idx_reserves_user; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_reserves_user ON public.reserves USING btree (user_id);


--
-- Name: messages_created_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX messages_created_idx ON public.messages USING btree (created_at DESC);


--
-- Name: content_reports content_reports_reporter_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.content_reports
    ADD CONSTRAINT content_reports_reporter_fkey FOREIGN KEY (reporter) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: event_images event_images_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_images
    ADD CONSTRAINT event_images_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: event_images event_images_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.event_images
    ADD CONSTRAINT event_images_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: events events_activity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_activity_id_fkey FOREIGN KEY (activity_id) REFERENCES public.activities(id) ON DELETE SET NULL;


--
-- Name: events events_payment_method_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_payment_method_id_fkey FOREIGN KEY (payment_method_id) REFERENCES public.payment_methods(id) ON DELETE SET NULL;


--
-- Name: events events_user_create_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.events
    ADD CONSTRAINT events_user_create_id_fkey FOREIGN KEY (user_create_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: lottery_entries lottery_entries_offer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_entries
    ADD CONSTRAINT lottery_entries_offer_id_fkey FOREIGN KEY (offer_id) REFERENCES public.lottery_offers(id) ON DELETE CASCADE;


--
-- Name: lottery_entries lottery_entries_payment_method_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_entries
    ADD CONSTRAINT lottery_entries_payment_method_id_fkey FOREIGN KEY (payment_method_id) REFERENCES public.payment_methods(id) ON DELETE SET NULL;


--
-- Name: lottery_entries lottery_entries_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_entries
    ADD CONSTRAINT lottery_entries_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: lottery_offers lottery_offers_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lottery_offers
    ADD CONSTRAINT lottery_offers_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: messages messages_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.messages
    ADD CONSTRAINT messages_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: newsletter_subscriptions newsletter_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.newsletter_subscriptions
    ADD CONSTRAINT newsletter_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: poll_votes poll_votes_poll_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_poll_id_fkey FOREIGN KEY (poll_id) REFERENCES public.polls(id) ON DELETE CASCADE;


--
-- Name: poll_votes poll_votes_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.poll_votes
    ADD CONSTRAINT poll_votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: polls polls_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.polls
    ADD CONSTRAINT polls_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: push_subscriptions push_subscriptions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.push_subscriptions
    ADD CONSTRAINT push_subscriptions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: reserves reserves_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;


--
-- Name: reserves reserves_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reserves
    ADD CONSTRAINT reserves_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: world_neighbors world_neighbors_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.world_neighbors
    ADD CONSTRAINT world_neighbors_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


--
-- Name: activities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;

--
-- Name: activities activities_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY activities_select ON public.activities FOR SELECT USING (true);


--
-- Name: activities activities_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY activities_write ON public.activities USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: community_links; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.community_links ENABLE ROW LEVEL SECURITY;

--
-- Name: community_links community_links_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY community_links_select ON public.community_links FOR SELECT USING (true);


--
-- Name: community_links community_links_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY community_links_write ON public.community_links USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: content_reports; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: content_reports content_reports_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_reports_admin ON public.content_reports USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: content_reports content_reports_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY content_reports_insert ON public.content_reports FOR INSERT WITH CHECK ((auth.uid() IS NOT NULL));


--
-- Name: event_images; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.event_images ENABLE ROW LEVEL SECURITY;

--
-- Name: event_images event_images_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_images_delete ON public.event_images FOR DELETE USING ((public.is_admin() OR (user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.events e
  WHERE ((e.id = event_images.event_id) AND (e.user_create_id = auth.uid()))))));


--
-- Name: event_images event_images_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_images_insert ON public.event_images FOR INSERT WITH CHECK (((auth.uid() IS NOT NULL) AND (public.is_admin() OR (EXISTS ( SELECT 1
   FROM public.events e
  WHERE ((e.id = event_images.event_id) AND (e.user_create_id = auth.uid())))))));


--
-- Name: event_images event_images_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY event_images_select ON public.event_images FOR SELECT USING (true);


--
-- Name: events; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

--
-- Name: events events_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_delete ON public.events FOR DELETE USING (public.is_admin());


--
-- Name: events events_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_insert ON public.events FOR INSERT WITH CHECK ((auth.uid() = user_create_id));


--
-- Name: events events_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_select ON public.events FOR SELECT USING (true);


--
-- Name: events events_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY events_update ON public.events FOR UPDATE USING ((public.is_admin() OR (auth.uid() = user_create_id)));


--
-- Name: site_gallery_subcategories gallery_subcats_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY gallery_subcats_select ON public.site_gallery_subcategories FOR SELECT USING (true);


--
-- Name: site_gallery_subcategories gallery_subcats_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY gallery_subcats_write ON public.site_gallery_subcategories USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: lottery_entries; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lottery_entries ENABLE ROW LEVEL SECURITY;

--
-- Name: lottery_entries lottery_entries_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_entries_delete ON public.lottery_entries FOR DELETE USING (((auth.uid() = user_id) OR public.is_admin() OR (EXISTS ( SELECT 1
   FROM public.lottery_offers o
  WHERE ((o.id = lottery_entries.offer_id) AND (o.user_id = auth.uid()))))));


--
-- Name: lottery_entries lottery_entries_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_entries_insert ON public.lottery_entries FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: lottery_entries lottery_entries_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_entries_select ON public.lottery_entries FOR SELECT USING ((auth.uid() IS NOT NULL));


--
-- Name: lottery_entries lottery_entries_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_entries_update ON public.lottery_entries FOR UPDATE USING ((public.is_admin() OR (EXISTS ( SELECT 1
   FROM public.lottery_offers o
  WHERE ((o.id = lottery_entries.offer_id) AND (o.user_id = auth.uid()))))));


--
-- Name: lottery_offers; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.lottery_offers ENABLE ROW LEVEL SECURITY;

--
-- Name: lottery_offers lottery_offers_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_offers_delete ON public.lottery_offers FOR DELETE USING (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: lottery_offers lottery_offers_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_offers_insert ON public.lottery_offers FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: lottery_offers lottery_offers_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_offers_select ON public.lottery_offers FOR SELECT USING ((auth.uid() IS NOT NULL));


--
-- Name: lottery_offers lottery_offers_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY lottery_offers_update ON public.lottery_offers FOR UPDATE USING (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: messages; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

--
-- Name: messages messages_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY messages_delete ON public.messages FOR DELETE TO authenticated USING (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: messages messages_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY messages_insert ON public.messages FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: messages messages_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY messages_select ON public.messages FOR SELECT TO authenticated USING (true);


--
-- Name: world_neighbors neighbors_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY neighbors_delete ON public.world_neighbors FOR DELETE TO authenticated USING (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: world_neighbors neighbors_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY neighbors_insert ON public.world_neighbors FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: world_neighbors neighbors_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY neighbors_select ON public.world_neighbors FOR SELECT USING (true);


--
-- Name: world_neighbors neighbors_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY neighbors_update ON public.world_neighbors FOR UPDATE TO authenticated USING (((auth.uid() = user_id) OR public.is_admin())) WITH CHECK (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: newsletter_subscriptions newsletter_admin_read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY newsletter_admin_read ON public.newsletter_subscriptions FOR SELECT USING (public.is_admin());


--
-- Name: newsletter_subscriptions newsletter_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY newsletter_own ON public.newsletter_subscriptions USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));


--
-- Name: newsletter_subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.newsletter_subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: payment_methods; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;

--
-- Name: payment_methods payment_methods_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY payment_methods_select ON public.payment_methods FOR SELECT USING (true);


--
-- Name: payment_methods payment_methods_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY payment_methods_write ON public.payment_methods USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: poll_votes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;

--
-- Name: poll_votes poll_votes_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY poll_votes_delete ON public.poll_votes FOR DELETE TO authenticated USING (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: poll_votes poll_votes_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY poll_votes_insert ON public.poll_votes FOR INSERT TO authenticated WITH CHECK ((auth.uid() = user_id));


--
-- Name: poll_votes poll_votes_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY poll_votes_select ON public.poll_votes FOR SELECT USING (true);


--
-- Name: polls; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;

--
-- Name: polls polls_admin; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY polls_admin ON public.polls TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: polls polls_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY polls_select ON public.polls FOR SELECT USING (true);


--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles profiles_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_insert ON public.profiles FOR INSERT WITH CHECK ((auth.uid() = id));


--
-- Name: profiles profiles_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_select ON public.profiles FOR SELECT USING ((auth.uid() IS NOT NULL));


--
-- Name: profiles profiles_update; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY profiles_update ON public.profiles FOR UPDATE USING (((auth.uid() = id) OR public.is_owner()));


--
-- Name: push_subscriptions push_own; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY push_own ON public.push_subscriptions USING ((auth.uid() = user_id)) WITH CHECK ((auth.uid() = user_id));


--
-- Name: push_subscriptions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

--
-- Name: reserves; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.reserves ENABLE ROW LEVEL SECURITY;

--
-- Name: reserves reserves_delete; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY reserves_delete ON public.reserves FOR DELETE USING (((auth.uid() = user_id) OR public.is_admin()));


--
-- Name: reserves reserves_insert; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY reserves_insert ON public.reserves FOR INSERT WITH CHECK ((auth.uid() = user_id));


--
-- Name: reserves reserves_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY reserves_select ON public.reserves FOR SELECT USING (true);


--
-- Name: site_activities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_activities ENABLE ROW LEVEL SECURITY;

--
-- Name: site_activities site_activities_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_activities_select ON public.site_activities FOR SELECT USING (true);


--
-- Name: site_activities site_activities_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_activities_write ON public.site_activities USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_festivities; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_festivities ENABLE ROW LEVEL SECURITY;

--
-- Name: site_festivities site_festivities_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_festivities_select ON public.site_festivities FOR SELECT USING (true);


--
-- Name: site_festivities site_festivities_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_festivities_write ON public.site_festivities USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_gallery; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_gallery ENABLE ROW LEVEL SECURITY;

--
-- Name: site_gallery_categories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_gallery_categories ENABLE ROW LEVEL SECURITY;

--
-- Name: site_gallery_categories site_gallery_categories_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_gallery_categories_select ON public.site_gallery_categories FOR SELECT USING (true);


--
-- Name: site_gallery_categories site_gallery_categories_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_gallery_categories_write ON public.site_gallery_categories USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_gallery site_gallery_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_gallery_select ON public.site_gallery FOR SELECT USING (true);


--
-- Name: site_gallery_subcategories; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_gallery_subcategories ENABLE ROW LEVEL SECURITY;

--
-- Name: site_gallery site_gallery_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_gallery_write ON public.site_gallery USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_info; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_info ENABLE ROW LEVEL SECURITY;

--
-- Name: site_info site_info_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_info_select ON public.site_info FOR SELECT USING (true);


--
-- Name: site_info site_info_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_info_write ON public.site_info USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_legal; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_legal ENABLE ROW LEVEL SECURITY;

--
-- Name: site_legal site_legal_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_legal_select ON public.site_legal FOR SELECT USING (true);


--
-- Name: site_legal site_legal_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_legal_write ON public.site_legal USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_places; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_places ENABLE ROW LEVEL SECURITY;

--
-- Name: site_places site_places_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_places_select ON public.site_places FOR SELECT USING (true);


--
-- Name: site_places site_places_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_places_write ON public.site_places USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: site_videos; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.site_videos ENABLE ROW LEVEL SECURITY;

--
-- Name: site_videos site_videos_select; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_videos_select ON public.site_videos FOR SELECT USING (true);


--
-- Name: site_videos site_videos_write; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY site_videos_write ON public.site_videos USING (public.is_admin()) WITH CHECK (public.is_admin());


--
-- Name: world_neighbors; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.world_neighbors ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: -
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION handle_new_user(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.handle_new_user() TO anon;
GRANT ALL ON FUNCTION public.handle_new_user() TO authenticated;
GRANT ALL ON FUNCTION public.handle_new_user() TO service_role;


--
-- Name: FUNCTION is_admin(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.is_admin() TO anon;
GRANT ALL ON FUNCTION public.is_admin() TO authenticated;
GRANT ALL ON FUNCTION public.is_admin() TO service_role;


--
-- Name: FUNCTION is_owner(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.is_owner() TO anon;
GRANT ALL ON FUNCTION public.is_owner() TO authenticated;
GRANT ALL ON FUNCTION public.is_owner() TO service_role;


--
-- Name: FUNCTION public_stats(); Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON FUNCTION public.public_stats() TO anon;
GRANT ALL ON FUNCTION public.public_stats() TO authenticated;
GRANT ALL ON FUNCTION public.public_stats() TO service_role;


--
-- Name: TABLE activities; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.activities TO anon;
GRANT ALL ON TABLE public.activities TO authenticated;
GRANT ALL ON TABLE public.activities TO service_role;


--
-- Name: SEQUENCE activities_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.activities_id_seq TO anon;
GRANT ALL ON SEQUENCE public.activities_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.activities_id_seq TO service_role;


--
-- Name: TABLE community_links; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.community_links TO anon;
GRANT ALL ON TABLE public.community_links TO authenticated;
GRANT ALL ON TABLE public.community_links TO service_role;


--
-- Name: SEQUENCE community_links_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.community_links_id_seq TO anon;
GRANT ALL ON SEQUENCE public.community_links_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.community_links_id_seq TO service_role;


--
-- Name: TABLE content_reports; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.content_reports TO anon;
GRANT ALL ON TABLE public.content_reports TO authenticated;
GRANT ALL ON TABLE public.content_reports TO service_role;


--
-- Name: SEQUENCE content_reports_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.content_reports_id_seq TO anon;
GRANT ALL ON SEQUENCE public.content_reports_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.content_reports_id_seq TO service_role;


--
-- Name: TABLE event_images; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.event_images TO anon;
GRANT ALL ON TABLE public.event_images TO authenticated;
GRANT ALL ON TABLE public.event_images TO service_role;


--
-- Name: SEQUENCE event_images_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.event_images_id_seq TO anon;
GRANT ALL ON SEQUENCE public.event_images_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.event_images_id_seq TO service_role;


--
-- Name: TABLE events; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.events TO anon;
GRANT ALL ON TABLE public.events TO authenticated;
GRANT ALL ON TABLE public.events TO service_role;


--
-- Name: SEQUENCE events_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.events_id_seq TO anon;
GRANT ALL ON SEQUENCE public.events_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.events_id_seq TO service_role;


--
-- Name: TABLE lottery_entries; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.lottery_entries TO anon;
GRANT ALL ON TABLE public.lottery_entries TO authenticated;
GRANT ALL ON TABLE public.lottery_entries TO service_role;


--
-- Name: SEQUENCE lottery_entries_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.lottery_entries_id_seq TO anon;
GRANT ALL ON SEQUENCE public.lottery_entries_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.lottery_entries_id_seq TO service_role;


--
-- Name: TABLE lottery_offers; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.lottery_offers TO anon;
GRANT ALL ON TABLE public.lottery_offers TO authenticated;
GRANT ALL ON TABLE public.lottery_offers TO service_role;


--
-- Name: SEQUENCE lottery_offers_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.lottery_offers_id_seq TO anon;
GRANT ALL ON SEQUENCE public.lottery_offers_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.lottery_offers_id_seq TO service_role;


--
-- Name: TABLE messages; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.messages TO anon;
GRANT ALL ON TABLE public.messages TO authenticated;
GRANT ALL ON TABLE public.messages TO service_role;


--
-- Name: SEQUENCE messages_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.messages_id_seq TO anon;
GRANT ALL ON SEQUENCE public.messages_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.messages_id_seq TO service_role;


--
-- Name: TABLE newsletter_subscriptions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.newsletter_subscriptions TO anon;
GRANT ALL ON TABLE public.newsletter_subscriptions TO authenticated;
GRANT ALL ON TABLE public.newsletter_subscriptions TO service_role;


--
-- Name: TABLE payment_methods; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.payment_methods TO anon;
GRANT ALL ON TABLE public.payment_methods TO authenticated;
GRANT ALL ON TABLE public.payment_methods TO service_role;


--
-- Name: SEQUENCE payment_methods_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.payment_methods_id_seq TO anon;
GRANT ALL ON SEQUENCE public.payment_methods_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.payment_methods_id_seq TO service_role;


--
-- Name: TABLE poll_votes; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.poll_votes TO anon;
GRANT ALL ON TABLE public.poll_votes TO authenticated;
GRANT ALL ON TABLE public.poll_votes TO service_role;


--
-- Name: SEQUENCE poll_votes_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.poll_votes_id_seq TO anon;
GRANT ALL ON SEQUENCE public.poll_votes_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.poll_votes_id_seq TO service_role;


--
-- Name: TABLE polls; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.polls TO anon;
GRANT ALL ON TABLE public.polls TO authenticated;
GRANT ALL ON TABLE public.polls TO service_role;


--
-- Name: SEQUENCE polls_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.polls_id_seq TO anon;
GRANT ALL ON SEQUENCE public.polls_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.polls_id_seq TO service_role;


--
-- Name: TABLE profiles; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.profiles TO anon;
GRANT ALL ON TABLE public.profiles TO authenticated;
GRANT ALL ON TABLE public.profiles TO service_role;


--
-- Name: TABLE push_subscriptions; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.push_subscriptions TO anon;
GRANT ALL ON TABLE public.push_subscriptions TO authenticated;
GRANT ALL ON TABLE public.push_subscriptions TO service_role;


--
-- Name: SEQUENCE push_subscriptions_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.push_subscriptions_id_seq TO anon;
GRANT ALL ON SEQUENCE public.push_subscriptions_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.push_subscriptions_id_seq TO service_role;


--
-- Name: TABLE reserves; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.reserves TO anon;
GRANT ALL ON TABLE public.reserves TO authenticated;
GRANT ALL ON TABLE public.reserves TO service_role;


--
-- Name: SEQUENCE reserves_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.reserves_id_seq TO anon;
GRANT ALL ON SEQUENCE public.reserves_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.reserves_id_seq TO service_role;


--
-- Name: TABLE site_activities; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_activities TO anon;
GRANT ALL ON TABLE public.site_activities TO authenticated;
GRANT ALL ON TABLE public.site_activities TO service_role;


--
-- Name: TABLE site_festivities; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_festivities TO anon;
GRANT ALL ON TABLE public.site_festivities TO authenticated;
GRANT ALL ON TABLE public.site_festivities TO service_role;


--
-- Name: TABLE site_gallery; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_gallery TO anon;
GRANT ALL ON TABLE public.site_gallery TO authenticated;
GRANT ALL ON TABLE public.site_gallery TO service_role;


--
-- Name: TABLE site_gallery_categories; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_gallery_categories TO anon;
GRANT ALL ON TABLE public.site_gallery_categories TO authenticated;
GRANT ALL ON TABLE public.site_gallery_categories TO service_role;


--
-- Name: SEQUENCE site_gallery_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.site_gallery_id_seq TO anon;
GRANT ALL ON SEQUENCE public.site_gallery_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.site_gallery_id_seq TO service_role;


--
-- Name: TABLE site_gallery_subcategories; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_gallery_subcategories TO anon;
GRANT ALL ON TABLE public.site_gallery_subcategories TO authenticated;
GRANT ALL ON TABLE public.site_gallery_subcategories TO service_role;


--
-- Name: SEQUENCE site_gallery_subcategories_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.site_gallery_subcategories_id_seq TO anon;
GRANT ALL ON SEQUENCE public.site_gallery_subcategories_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.site_gallery_subcategories_id_seq TO service_role;


--
-- Name: TABLE site_info; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_info TO anon;
GRANT ALL ON TABLE public.site_info TO authenticated;
GRANT ALL ON TABLE public.site_info TO service_role;


--
-- Name: TABLE site_legal; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_legal TO anon;
GRANT ALL ON TABLE public.site_legal TO authenticated;
GRANT ALL ON TABLE public.site_legal TO service_role;


--
-- Name: TABLE site_places; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_places TO anon;
GRANT ALL ON TABLE public.site_places TO authenticated;
GRANT ALL ON TABLE public.site_places TO service_role;


--
-- Name: TABLE site_videos; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.site_videos TO anon;
GRANT ALL ON TABLE public.site_videos TO authenticated;
GRANT ALL ON TABLE public.site_videos TO service_role;


--
-- Name: SEQUENCE site_videos_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.site_videos_id_seq TO anon;
GRANT ALL ON SEQUENCE public.site_videos_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.site_videos_id_seq TO service_role;


--
-- Name: TABLE world_neighbors; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON TABLE public.world_neighbors TO anon;
GRANT ALL ON TABLE public.world_neighbors TO authenticated;
GRANT ALL ON TABLE public.world_neighbors TO service_role;


--
-- Name: SEQUENCE world_neighbors_id_seq; Type: ACL; Schema: public; Owner: -
--

GRANT ALL ON SEQUENCE public.world_neighbors_id_seq TO anon;
GRANT ALL ON SEQUENCE public.world_neighbors_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.world_neighbors_id_seq TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: -
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- PostgreSQL database dump complete
--


