const { test } = require("node:test");
const assert = require("node:assert/strict");
const { KobisAdapter, PremierLeagueAdapter, IgdbAdapter } = require("../dist/src/collection/adapters/official-sources.js");
const { normalize } = require("../dist/src/collection/domain/provider-record.js");

async function mockProvider(run, response) {
  const original = global.fetch;
  global.fetch = async (...args) => response(...args);
  try { await run(); } finally { global.fetch = original; }
}
function ok(value) { return { ok: true, json: async () => value }; }

test("KOBIS preserves day-only KR theatrical date, ignores undated rows", async () => {
  const previous = process.env.KOBIS_API_KEY;
  process.env.KOBIS_API_KEY = "fake-test-key";
  try {
    await mockProvider(async () => {
      const records = await new KobisAdapter().fetch({category:"movie",market:"KR"}, "daily");
      assert.equal(records.length, 1);
      assert.equal(normalize(records[0], {category:"movie",market:"KR"}).time.value, "2026-11-12");
    }, async url => url.pathname.includes("searchMovieInfo")
      ? ok({movieInfoResult:{movieInfo:{movieCd:"20260001",movieNm:"Sample",openDt:"20261112",typeNm:"장편",genres:[{genreNm:"액션"}],companys:[{companyNm:"월트디즈니컴퍼니코리아",companyPartNm:"배급사"}]}}})
      : ok({ movieListResult: { movieList: [
      { movieCd:"20260001", movieNm:"Sample", openDt:"20261112", typeNm:"장편", genreAlt:"액션", companys:[{companyNm:"월트디즈니컴퍼니코리아"}] },
      { movieCd:"20260002", movieNm:"Unknown", openDt:"" },
    ] } }));
  } finally {
    if (previous === undefined) delete process.env.KOBIS_API_KEY;
    else process.env.KOBIS_API_KEY = previous;
  }
});

test("KOBIS splits a dense date window after the page limit without dropping later pages", async () => {
  const previous = process.env.KOBIS_API_KEY;
  process.env.KOBIS_API_KEY = "fake-test-key";
  const requests = [];
  try {
    await mockProvider(async () => {
      const records = await new KobisAdapter().fetch({category:"movie",market:"KR"}, "daily");
      assert.deepEqual(records.map(row => row.externalId), ["dense-window-hit"]);
      assert.equal(normalize(records[0], {category:"movie",market:"KR"}).time.value, "2026-11-20");
    }, async url => {
      if (url.pathname.includes("searchMovieInfo"))
        return ok({movieInfoResult:{movieInfo:{movieCd:"dense-window-hit",movieNm:"Recovered",openDt:"20261120",typeNm:"장편",genres:[{genreNm:"액션"}],companys:[{companyNm:"(주)쇼박스",companyPartNm:"배급사"}]}}});
      const start = url.searchParams.get("openStartDt");
      const end = url.searchParams.get("openEndDt");
      const page = Number(url.searchParams.get("curPage"));
      requests.push({start,end,page});
      if (start === "20261101" && end === "20261130") {
        return ok({movieListResult:{movieList:Array.from({length:100},(_,n)=>({movieCd:`overflow-${page}-${n}`,movieNm:"Other",openDt:"20261120",companys:[]}))}});
      }
      if (start === "20261116" && end === "20261130") {
        return ok({movieListResult:{movieList:[{movieCd:"dense-window-hit",movieNm:"Recovered",openDt:"20261120",typeNm:"장편",genreAlt:"액션",companys:[{companyNm:"쇼박스"}]}]}});
      }
      return ok({movieListResult:{movieList:[]}});
    });
    assert.equal(requests.filter(row => row.start === "20261101" && row.end === "20261130").length, 20);
    assert.ok(requests.some(row => row.start === "20261101" && row.end === "20261115"));
    assert.ok(requests.some(row => row.start === "20261116" && row.end === "20261130"));
  } finally {
    if (previous === undefined) delete process.env.KOBIS_API_KEY;
    else process.env.KOBIS_API_KEY = previous;
  }
});

test("KOBIS keeps a one-day page overflow as an explicit provider failure", async () => {
  const previous = process.env.KOBIS_API_KEY;
  process.env.KOBIS_API_KEY = "fake-test-key";
  try {
    await mockProvider(async () => {
      await assert.rejects(
        new KobisAdapter().fetch({category:"movie",market:"KR"}, "daily"),
        /PROVIDER_PAGE_LIMIT/,
      );
    }, async url => {
      const start = url.searchParams.get("openStartDt");
      const end = url.searchParams.get("openEndDt");
      if (start <= "20261120" && end >= "20261120") {
        const page = Number(url.searchParams.get("curPage"));
        return ok({movieListResult:{movieList:Array.from({length:100},(_,n)=>({movieCd:`overflow-${page}-${n}`,movieNm:"Other",openDt:"20261120",companys:[]}))}});
      }
      return ok({movieListResult:{movieList:[]}});
    });
  } finally {
    if (previous === undefined) delete process.env.KOBIS_API_KEY;
    else process.env.KOBIS_API_KEY = previous;
  }
});


test("KOBIS excludes independent, art, short and documentary titles without commercial distribution", async () => {
  const saved = process.env.KOBIS_API_KEY;
  process.env.KOBIS_API_KEY = "mock";
  try {
    await mockProvider(async () => {
      const rows = await new KobisAdapter().fetch({category:"movie",market:"KR"}, "daily");
      assert.deepEqual(rows.map(row => row.externalId), ["major"]);
    }, async url => url.pathname.includes("searchMovieInfo")
      ? ok({movieInfoResult:{movieInfo:{movieCd:url.searchParams.get("movieCd"),movieNm:"Mainstream",openDt:"20261120",typeNm:"장편",genreAlt:url.searchParams.get("movieCd")==="art"?"다큐멘터리":"액션",companys:[{companyNm:"(주)쇼박스",companyPartNm:url.searchParams.get("movieCd")==="art"?"제작사":"배급사"}]}}})
      : ok({movieListResult:{movieList:[
      {movieCd:"major",movieNm:"Mainstream",openDt:"20261120",typeNm:"장편",genreAlt:"액션",companys:[{companyNm:"(주)쇼박스"}]},
      {movieCd:"indie",movieNm:"Independent",openDt:"20261120",typeNm:"장편",genreAlt:"드라마",companys:[{companyNm:"독립영화배급"}]},
      {movieCd:"art",movieNm:"Art",openDt:"20261120",typeNm:"장편",genreAlt:"다큐멘터리",companys:[{companyNm:"쇼박스"}]},
      {movieCd:"short",movieNm:"Short",openDt:"20261120",typeNm:"단편",genreAlt:"드라마",companys:[{companyNm:"쇼박스"}]},
    ]}}));
  } finally {
    if (saved === undefined) delete process.env.KOBIS_API_KEY;
    else process.env.KOBIS_API_KEY = saved;
  }
});

test("EPL uncertain SCHEDULED kickoff does not become a false exact time", async () => {
  const previous = process.env.FOOTBALL_DATA_API_KEY;
  process.env.FOOTBALL_DATA_API_KEY = "fake-test-key";
  try {
    await mockProvider(async () => {
      const records = await new PremierLeagueAdapter().fetch({category:"epl",market:"WORLD"}, "daily");
      assert.equal(records.length, 2);
      assert.equal(normalize(records.find(x => x.externalId === "1"), {category:"epl",market:"WORLD"}).time.type, "unknown");
      assert.equal(normalize(records.find(x => x.externalId === "2"), {category:"epl",market:"WORLD"}).time.type, "instant");
    }, async () => ok({matches: [
      {id:1, status:"SCHEDULED", utcDate:"2026-12-20T15:00:00Z", homeTeam:{id:10,name:"A"},awayTeam:{id:20,name:"B"}},
      {id:2, status:"TIMED", utcDate:"2026-12-20T15:00:00Z", homeTeam:{id:10,name:"A"},awayTeam:{id:20,name:"B"}},
    ]}));
  } finally {
    if (previous === undefined) delete process.env.FOOTBALL_DATA_API_KEY;
    else process.env.FOOTBALL_DATA_API_KEY = previous;
  }
});

test("EPL skips unpublished future season 404 but keeps current matches", async () => {
  const previous = process.env.FOOTBALL_DATA_API_KEY;
  process.env.FOOTBALL_DATA_API_KEY = "fake-test-key";
  try {
    await mockProvider(async () => {
      const records = await new PremierLeagueAdapter().fetch({category:"epl",market:"WORLD"}, "daily");
      assert.equal(records.length, 1);
    }, async url => url.searchParams.get("season") === "2027"
      ? {ok:false,status:404}
      : ok({matches:[{id:1,status:"TIMED",utcDate:"2026-11-20T12:00:00Z",homeTeam:{id:1,name:"Home"},awayTeam:{id:2,name:"Away"}}]}));
  } finally {
    if (previous === undefined) delete process.env.FOOTBALL_DATA_API_KEY;
    else process.env.FOOTBALL_DATA_API_KEY = previous;
  }
});

test("IGDB collects worldwide and country releases separately without inventing dates", async () => {
  const saved = [process.env.IGDB_CLIENT_ID, process.env.IGDB_CLIENT_SECRET];
  process.env.IGDB_CLIENT_ID = "fake-id";
  process.env.IGDB_CLIENT_SECRET = "fake-secret";
  try {
    await mockProvider(async () => {
      const adapter = new IgdbAdapter();
      assert.deepEqual(adapter.scopes.map(x => x.market), ["WORLD", "KR", "JP", "AU", "NZ", "CN", "BR"]);
      const korean = await adapter.fetch({category:"game",market:"KR"}, "daily");
      assert.equal(korean.length, 2);
      assert.deepEqual(korean.map(x => normalize(x, {category:"game",market:"KR"}).devices[0]), ["ios", "android"]);
      const worldwide = await adapter.fetch({category:"game",market:"WORLD"}, "daily");
      assert.equal(worldwide.length, 4);
      assert.deepEqual(new Set(worldwide.map(x => x.externalId)), new Set(["5", "7", "8", "9"]));
      assert.equal(normalize(worldwide[0], {category:"game",market:"WORLD"}).market, "WORLD");
      assert.deepEqual(worldwide.map(x => normalize(x, {category:"game",market:"WORLD"}).sourceReleaseRegion), [1,2,7,8]);
      assert.equal(normalize(korean[0], {category:"game",market:"KR"}).sourceReleaseRegion, 9);
      assert.equal(worldwide.find(x => x.externalId === "5").content.posterUrl, "https://images.igdb.com/igdb/image/upload/t_cover_big/co1234.jpg");
      const japanese = await adapter.fetch({category:"game",market:"JP"}, "daily");
      assert.equal(japanese.length, 1);
      assert.equal(normalize(japanese[0], {category:"game",market:"JP"}).market, "JP");
      assert.notEqual(worldwide[0].variantKey, korean[0].variantKey);
    }, async (url, options) => {
      if (url.toString().includes("twitch")) return ok({access_token:"fake-token"});
      const body = options.body;
      assert.match(body, /& platform = \(7,8,9,38,46,48,167,11,12,49,169,130,508,34,39\)/);
      const region = Number(body.match(/release_region = (\d+)/)?.[1]);
      const from = Number(body.match(/date >= (\d+)/)?.[1]);
      const to = Number(body.match(/date < (\d+)/)?.[1]);
      const rows = [
          {id:1,date:1795132800,game:{id:99,name:"Sample Game",game_type:0},platform:{id:6,name:"PC (Microsoft Windows)"},release_region:9,date_format:0,y:2026,m:11},
          {id:3,date:1795132800,game:{id:99,name:"Sample Game",game_type:0},platform:{id:39,name:"iOS"},release_region:9,date_format:0,y:2026,m:11},
          {id:4,date:1795132800,game:{id:99,name:"Sample Game",game_type:0},platform:{id:34,name:"Android"},release_region:9,date_format:0,y:2026,m:11},
          {id:5,date:1795132800,game:{id:99,name:"Sample Game",game_type:0,cover:{image_id:"co1234"}},platform:{id:48,name:"PlayStation 4"},release_region:8,date_format:0,y:2026,m:11},
          {id:6,date:1795132800,game:{id:99,name:"Sample Game",game_type:0},platform:{id:130,name:"Nintendo Switch"},release_region:5,date_format:0,y:2026,m:11},
          {id:7,date:1795132800,game:{id:101,name:"US Game",game_type:0},platform:{id:169,name:"Xbox Series X|S"},release_region:2,date_format:0,y:2026,m:11},
          {id:8,date:1795132800,game:{id:102,name:"EU Game",game_type:0},platform:{id:167,name:"PlayStation 5"},release_region:1,date_format:0,y:2026,m:11},
          {id:9,date:1795132800,game:{id:103,name:"Asia Game",game_type:0},platform:{id:508,name:"Nintendo Switch 2"},release_region:7,date_format:0,y:2026,m:11},
          {id:2,game:{id:99,name:"Sample Game",game_type:0},platform:{id:6,name:"PC (Microsoft Windows)"},release_region:9,date_format:2,y:2026},
        ];
      return ok(rows.filter(row => row.release_region === region && row.date >= from && row.date < to));
    });
  } finally {
    for (const [i, key] of ["IGDB_CLIENT_ID","IGDB_CLIENT_SECRET"].entries()) {
      if (saved[i] === undefined) delete process.env[key];
      else process.env[key] = saved[i];
    }
  }
});

test("OTT category preserves OTT movie distinct from series", () => {
  const input = {
    externalId:"test-movie", variantKey:"kr-netflix", kind:"ott_season_premiere",
    ottCategory:"movie", title:"OTT movie",
    content:{externalId:"movie-1",kind:"movie",title:"OTT movie"},
    seasonNumber:null,status:"scheduled",time:{type:"date_only",value:"2026-11-20"},
    market:"KR",venueCountry:null,services:["netflix"],devices:[],
    home:null,away:null,sourceUrl:"https://www.netflix.com/",sourceUpdatedAt:null,
  };
  assert.equal(normalize(input, {category:"ott",market:"KR"}).ottCategory,"movie");
  assert.throws(() => normalize({...input,seasonNumber:1},{category:"ott",market:"KR"}), /INVALID_OTT_CATEGORY/);
});
