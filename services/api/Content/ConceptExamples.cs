namespace DevWiki.Api.Content;

/// <summary>
/// Code examples for every concept beyond the entry point, whose two live with the concept itself.
/// All examples of one concept show the same habit tracker scenario, so Peek can put two stacks side by side.
/// An example that reads the same in two stacks is written once and lists both.
/// </summary>
public static class SeedConceptExamples
{
    public static IReadOnlyDictionary<string, IReadOnlyList<ConceptExample>> ById { get; } = new Dictionary<string, IReadOnlyList<ConceptExample>>
    {
        ["http-request"] = ForScenario("The habit tracker sends POST /habits/7/completions with a date in the body to mark habit 7 done.",
            new("http-request-aspnet", ["csharp-dotnet"], "csharp",
                "ASP.NET Core fills each parameter from the request: `id` from the path, `request` from the JSON body.",
                """
                app.MapPost("/habits/{id:int}/completions",
                    (int id, CompleteHabit request) =>
                        Results.Ok(new { id, request.Date }));

                public sealed record CompleteHabit(DateOnly Date);
                """),
            new("http-request-vapor", ["swift"], "swift",
                "Vapor hands you the whole request. You read the path and decode the body yourself.",
                """
                struct CompleteHabit: Content {
                    let date: String
                }

                app.post("habits", ":id", "completions") { req in
                    let id = try req.parameters.require("id", as: Int.self)
                    let body = try req.content.decode(CompleteHabit.self)
                    return "Habit \(id) done on \(body.date)"
                }
                """),
            new("http-request-fetch", ["react-typescript", "react-native"], "typescript",
                "The client builds the request: a method, a path, a header that names the body's format, and the body.",
                """
                export async function completeHabit(id: number, date: string) {
                  const response = await fetch(
                    `${apiUrl}/habits/${id}/completions`,
                    {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ date }),
                    },
                  );
                  if (!response.ok) {
                    throw new Error(`Request failed: ${response.status}`);
                  }
                }
                """),
            new("http-request-redux-thunk", ["redux"], "typescript",
                "A thunk sends the request and tells the store when it starts, succeeds or fails.",
                """
                export const completeHabit = createAsyncThunk(
                  'habits/complete',
                  async ({ id, date }: { id: number; date: string }) => {
                    const response = await fetch(
                      `${apiUrl}/habits/${id}/completions`,
                      {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ date }),
                      },
                    );
                    if (!response.ok) throw new Error('Could not save');
                    return id;
                  },
                );
                """)),

        ["endpoints"] = ForScenario("In the habit tracker, habits/today leads to today's list and habits/7 leads to one habit.",
            new("endpoints-aspnet", ["csharp-dotnet"], "csharp",
                "`{id:int}` only matches whole numbers, so `/habits/today` can't be mistaken for an ID.",
                """
                var habits = app.MapGroup("/habits");

                habits.MapGet("/today", (HabitService service) =>
                    service.GetTodayAsync());

                habits.MapGet("/{id:int}",
                    async (int id, HabitService service) =>
                        await service.FindAsync(id) is { } habit
                            ? Results.Ok(habit)
                            : Results.NotFound());
                """),
            new("endpoints-vapor", ["swift"], "swift",
                "A route collection keeps one feature's routes together. Vapor tries the fixed path `today` before `:id`.",
                """
                struct HabitController: RouteCollection {
                    let service: HabitService

                    func boot(routes: any RoutesBuilder) throws {
                        let habits = routes.grouped("habits")
                        habits.get("today") { _ in
                            try await service.today()
                        }
                        habits.get(":id") { req in
                            let id = try req.parameters.require("id", as: Int.self)
                            guard let habit = try await service.find(id) else {
                                throw Abort(.notFound)
                            }
                            return habit
                        }
                    }
                }
                """),
            new("endpoints-react-router", ["react-typescript"], "tsx",
                "In the browser, React Router matches the URL to a screen. The server's endpoints are separate.",
                """
                export function AppRoutes() {
                  return (
                    <Routes>
                      <Route path="/habits/today" element={<Today />} />
                      <Route path="/habits/:id" element={<HabitDetail />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  );
                }

                function HabitDetail() {
                  const { id } = useParams();
                  return <h1>Habit {id}</h1>;
                }
                """),
            new("endpoints-react-navigation", ["react-native"], "typescript",
                "React Navigation's linking settings match a link to a screen, and turn the ID into a number.",
                """
                export const linking = {
                  prefixes: ['habits://'],
                  config: {
                    screens: {
                      Today: 'habits/today',
                      HabitDetail: {
                        path: 'habits/:id',
                        parse: { id: Number },
                      },
                    },
                  },
                };
                """)),

        ["application-logic"] = ForScenario("Marking a habit done checks that the habit exists and isn't already done that day.",
            new("application-logic-service", ["csharp-dotnet"], "csharp",
                "The service takes plain values and returns a plain result. The endpoint decides which status code each result becomes.",
                """
                public enum CompleteResult { Done, NotFound, AlreadyDone }

                public sealed class HabitService(IHabitRepository habits)
                {
                    public async Task<CompleteResult> CompleteAsync(
                        int habitId, DateOnly date)
                    {
                        if (!await habits.ExistsAsync(habitId))
                            return CompleteResult.NotFound;

                        // False when that day was already saved.
                        return await habits.TryAddEntryAsync(habitId, date)
                            ? CompleteResult.Done
                            : CompleteResult.AlreadyDone;
                    }
                }
                """),
            new("application-logic-swift", ["swift"], "swift",
                "The service throws its own errors and never mentions HTTP, so a test can call it directly.",
                """
                enum HabitError: Error {
                    case notFound, alreadyDone
                }

                struct HabitService {
                    let habits: any HabitRepository

                    func complete(habitID: Int, on date: String) async throws {
                        guard try await habits.exists(habitID) else {
                            throw HabitError.notFound
                        }
                        // False when that day was already saved.
                        guard try await habits.addEntry(habitID, on: date) else {
                            throw HabitError.alreadyDone
                        }
                    }
                }
                """),
            new("application-logic-typescript", ["react-typescript", "react-native"], "typescript",
                "A plain function holds the rule, so any component can use it. The API still checks it again.",
                """
                type Habit = { id: number; name: string; doneOn: string[] };

                export function completeHabit(
                  habits: Habit[], id: number, date: string,
                ): Habit[] {
                  const habit = habits.find((item) => item.id === id);
                  if (!habit) throw new Error('Habit not found');
                  if (habit.doneOn.includes(date)) return habits;

                  return habits.map((item) => item.id === id
                    ? { ...item, doneOn: [...item.doneOn, date] }
                    : item);
                }
                """),
            new("application-logic-redux", ["redux"], "typescript",
                "The reducer holds the rule for how state changes. Redux Toolkit turns `push` into a safe copy.",
                """
                type Habit = { id: number; name: string; doneOn: string[] };
                type Completion = { id: number; date: string };

                const habitsSlice = createSlice({
                  name: 'habits',
                  initialState: [] as Habit[],
                  reducers: {
                    completed(state, action: PayloadAction<Completion>) {
                      const { id, date } = action.payload;
                      const habit = state.find((item) => item.id === id);
                      if (!habit || habit.doneOn.includes(date)) return;
                      habit.doneOn.push(date);
                    },
                  },
                });
                """)),

        ["data-models"] = ForScenario("A habit entry has an ID, the habit it belongs to, a date, and whether it was completed.",
            new("data-models-record", ["csharp-dotnet"], "csharp",
                "A record lists the fields once. Each type says what a field can hold, and nothing here is optional.",
                """
                public sealed record HabitEntry(
                    int Id,
                    int HabitId,
                    DateOnly Date,
                    bool Completed);
                """),
            new("data-models-fluent", ["swift"], "swift",
                "Fluent's property wrappers connect each Swift property to a column in the table.",
                """
                final class HabitEntry: Model, @unchecked Sendable {
                    static let schema = "habit_entries"

                    @ID(custom: "id") var id: Int?
                    @Field(key: "habit_id") var habitID: Int
                    @Field(key: "date") var date: String
                    @Field(key: "completed") var completed: Bool

                    init() {}
                }
                """),
            new("data-models-typescript", ["react-typescript", "react-native"], "typescript",
                "The interface describes the shape the app expects. TypeScript checks your code, not the data that arrives.",
                """
                export interface HabitEntry {
                  id: number;
                  habitId: number;
                  /** ISO date, such as 2027-01-02 */
                  date: string;
                  completed: boolean;
                }
                """),
            new("data-models-redux", ["redux"], "typescript",
                "An entity adapter stores entries by ID, so each one is kept in one place and is quick to find.",
                """
                interface HabitEntry {
                  id: number;
                  habitId: number;
                  date: string;
                  completed: boolean;
                }

                const entriesAdapter = createEntityAdapter<HabitEntry>();

                const entriesSlice = createSlice({
                  name: 'entries',
                  initialState: entriesAdapter.getInitialState(),
                  reducers: {
                    entriesLoaded: entriesAdapter.setAll,
                    entrySaved: entriesAdapter.upsertOne,
                  },
                });
                """),
            new("data-models-dapper", ["dapper"], "csharp",
                "Dapper matches columns to properties by name, and `AS` lines up names that differ. The date is a string because SQLite stores it as text.",
                """"
                var entries = await connection.QueryAsync<HabitEntry>("""
                    SELECT id, habit_id AS HabitId, date, completed
                    FROM habit_entries
                    """);

                public sealed class HabitEntry
                {
                    public int Id { get; init; }
                    public int HabitId { get; init; }
                    public string Date { get; init; } = "";
                    public bool Completed { get; init; }
                }
                """"),
            new("data-models-sqlite", ["sqlite"], "sql",
                "SQLite has no date or boolean type, so a date is text and true or false is 1 or 0. `CHECK` guards the values.",
                """
                CREATE TABLE habit_entries (
                    id        INTEGER PRIMARY KEY,
                    habit_id  INTEGER NOT NULL REFERENCES habits (id),
                    date      TEXT    NOT NULL,
                    completed INTEGER NOT NULL DEFAULT 0
                              CHECK (completed IN (0, 1)),
                    UNIQUE (habit_id, date)
                );
                """),
            new("data-models-postgresql", ["postgresql"], "sql",
                "PostgreSQL has real date and boolean types, and the database creates each ID.",
                """
                CREATE TABLE habit_entries (
                    id        integer GENERATED ALWAYS AS IDENTITY
                              PRIMARY KEY,
                    habit_id  integer NOT NULL REFERENCES habits (id),
                    date      date    NOT NULL,
                    completed boolean NOT NULL DEFAULT false,
                    UNIQUE (habit_id, date)
                );
                """)),

        ["dtos"] = ForScenario("The habit list returns each habit's ID, name and whether it's done today, and leaves out internal columns.",
            new("dtos-record", ["csharp-dotnet"], "csharp",
                "`OwnerId` stays on the server because the response type has no place for it.",
                """
                app.MapGet("/habits", async (IHabitRepository habits) =>
                {
                    var stored = await habits.GetAllAsync();
                    return stored.Select(habit => new HabitResponse(
                        habit.Id, habit.Name, habit.DoneToday));
                });

                public sealed record Habit(
                    int Id, string Name, string OwnerId, bool DoneToday);

                public sealed record HabitResponse(
                    int Id, string Name, bool DoneToday);
                """),
            new("dtos-vapor-content", ["swift"], "swift",
                "`Content` lets Vapor turn the struct into JSON. `ownerID` is never copied, so it can't leak.",
                """
                struct Habit {
                    let id: Int
                    let name: String
                    let ownerID: String
                    let doneToday: Bool
                }

                struct HabitResponse: Content {
                    let id: Int
                    let name: String
                    let doneToday: Bool

                    init(_ habit: Habit) {
                        id = habit.id
                        name = habit.name
                        doneToday = habit.doneToday
                    }
                }
                """),
            new("dtos-typescript", ["react-typescript", "react-native"], "typescript",
                "The client names the shape it expects back. `as` is a promise to TypeScript, not a check of the data.",
                """
                export interface HabitResponse {
                  id: number;
                  name: string;
                  doneToday: boolean;
                }

                export async function getHabits() {
                  const response = await fetch(`${apiUrl}/habits`);
                  if (!response.ok) {
                    throw new Error(`Request failed: ${response.status}`);
                  }
                  return (await response.json()) as HabitResponse[];
                }
                """),
            new("dtos-dapper", ["dapper"], "csharp",
                "Dapper can fill the response type straight from a query that selects only what the screen needs.",
                """"
                var habits = await connection.QueryAsync<HabitResponse>("""
                    SELECT h.id, h.name, EXISTS (
                        SELECT 1 FROM habit_entries e
                        WHERE e.habit_id = h.id AND e.date = @today
                          AND e.completed
                    ) AS DoneToday
                    FROM habits h
                    """, new { today });

                public sealed class HabitResponse
                {
                    public int Id { get; init; }
                    public string Name { get; init; } = "";
                    public bool DoneToday { get; init; }
                }
                """")),

        ["data-access"] = ForScenario("When today's view opens, the habit tracker reads the entries for that date.",
            new("data-access-dapper", ["dapper", "csharp-dotnet"], "csharp",
                "The repository owns the SQL. `@date` sends the value separately, so input can't change the query.",
                """"
                public sealed class HabitRepository(string connectionString)
                {
                    public async Task<IEnumerable<HabitEntry>> GetByDateAsync(
                        string date)
                    {
                        await using var connection =
                            new SqliteConnection(connectionString);
                        return await connection.QueryAsync<HabitEntry>("""
                            SELECT id, habit_id AS HabitId, date, completed
                            FROM habit_entries
                            WHERE date = @date
                            """, new { date });
                    }
                }
                """"),
            new("data-access-fluent", ["swift"], "swift",
                "Fluent writes the SQL from Swift code and sends the date as a parameter for you.",
                """
                struct HabitRepository {
                    let database: any Database

                    func entries(on date: String) async throws -> [HabitEntry] {
                        try await HabitEntry.query(on: database)
                            .filter(\.$date == date)
                            .sort(\.$habitID)
                            .all()
                    }
                }
                """),
            new("data-access-api-module", ["react-typescript", "react-native"], "typescript",
                "A client reads through the API, not the database. One function owns the URL, so components never build it.",
                """
                export async function getEntries(date: string) {
                  const query = new URLSearchParams({ date });
                  const response = await fetch(`${apiUrl}/entries?${query}`);
                  if (!response.ok) {
                    throw new Error(`Request failed: ${response.status}`);
                  }
                  return (await response.json()) as HabitEntry[];
                }
                """),
            new("data-access-rtk-query", ["redux"], "typescript",
                "RTK Query fetches the entries, keeps them in the store, and gives components a hook to read them.",
                """
                export const habitApi = createApi({
                  reducerPath: 'habitApi',
                  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
                  endpoints: (build) => ({
                    getEntries: build.query<HabitEntry[], string>({
                      query: (date) => ({ url: 'entries', params: { date } }),
                    }),
                  }),
                });

                export const { useGetEntriesQuery } = habitApi;
                """),
            new("data-access-sqlite", ["sqlite"], "sql",
                "`@date` is a placeholder that your code fills in. The index saves SQLite from reading every row.",
                """
                CREATE INDEX idx_habit_entries_date
                    ON habit_entries (date);

                SELECT id, habit_id, completed
                FROM habit_entries
                WHERE date = @date
                ORDER BY habit_id;
                """),
            new("data-access-postgresql", ["postgresql"], "sql",
                "PostgreSQL numbers its placeholders. `$1` is the date, sent separately from the SQL.",
                """
                PREPARE entries_by_date (date) AS
                SELECT id, habit_id, completed
                FROM habit_entries
                WHERE date = $1
                ORDER BY habit_id;

                EXECUTE entries_by_date ('2027-01-02');
                """)),

        ["testing"] = ForScenario("When nothing has been done today, today's list is empty.",
            new("testing-xunit", ["csharp-dotnet"], "csharp",
                "`WebApplicationFactory` starts the real app in memory, so the test covers the route and the JSON too.",
                """
                public sealed class TodayTests(
                    WebApplicationFactory<Program> factory)
                    : IClassFixture<WebApplicationFactory<Program>>
                {
                    [Fact]
                    public async Task TodayIsEmptyWhenNothingIsDone()
                    {
                        var client = factory.CreateClient();

                        var entries = await client
                            .GetFromJsonAsync<HabitEntry[]>("/habits/today");

                        Assert.NotNull(entries);
                        Assert.Empty(entries);
                    }
                }
                """),
            new("testing-vapor", ["swift"], "swift",
                "VaporTesting sends a request to the app without opening a network port.",
                """
                @Test("Today is empty when nothing is done")
                func todayIsEmpty() async throws {
                    try await withApp(configure: configure) { app in
                        try await app.testing().test(.GET, "habits/today") { res in
                            #expect(res.status == .ok)
                            let entries = try res.content.decode([HabitEntry].self)
                            #expect(entries.isEmpty)
                        }
                    }
                }
                """),
            new("testing-react", ["react-typescript"], "tsx",
                "Testing Library looks for what a person would see, so the test survives changes inside the component.",
                """
                import { render, screen } from '@testing-library/react';
                import { expect, test } from 'vitest';
                import { TodayList } from './TodayList';

                test('says so when nothing is done today', () => {
                  render(<TodayList entries={[]} />);

                  expect(screen.getByText('Nothing done yet today')).toBeTruthy();
                  expect(screen.queryAllByRole('listitem')).toHaveLength(0);
                });
                """),
            new("testing-react-native", ["react-native"], "tsx",
                "The idea is the same as on the web. React Native Testing Library renders native components instead of HTML.",
                """
                import { render, screen } from '@testing-library/react-native';
                import { TodayList } from './TodayList';

                test('says so when nothing is done today', async () => {
                  await render(<TodayList entries={[]} />);

                  expect(screen.getByText('Nothing done yet today')).toBeTruthy();
                });
                """),
            new("testing-redux", ["redux"], "typescript",
                "A selector is a plain function, so the test passes in state and checks the answer. No screen is needed.",
                """
                import { expect, test } from 'vitest';
                import { selectDoneOn } from './habitsSlice';

                test('today is empty when nothing is done', () => {
                  const state = {
                    entries: [
                      { id: 1, date: '2027-01-01', completed: true },
                      { id: 2, date: '2027-01-02', completed: false },
                    ],
                  };

                  expect(selectDoneOn(state, '2027-01-02')).toEqual([]);
                });
                """),
            new("testing-dapper", ["dapper"], "csharp",
                "The test runs the real SQL against an in-memory SQLite database. A mock couldn't catch a mistake in the query.",
                """"
                [Fact]
                public async Task TodayIsEmptyWhenNothingIsDone()
                {
                    await using var connection =
                        new SqliteConnection("Data Source=:memory:");
                    await connection.OpenAsync();
                    await connection.ExecuteAsync("""
                        CREATE TABLE habit_entries (date TEXT, completed INTEGER);
                        INSERT INTO habit_entries VALUES ('2027-01-01', 1);
                        """);

                    var done = await connection.ExecuteScalarAsync<int>("""
                        SELECT COUNT(*) FROM habit_entries
                        WHERE date = @today AND completed
                        """, new { today = "2027-01-02" });

                    Assert.Equal(0, done);
                }
                """"))
    };

    private static IReadOnlyList<ConceptExample> ForScenario(string scenario, params Sample[] samples) =>
        samples.Select(sample => new ConceptExample(sample.Id, sample.StackKeys, sample.Language, scenario, sample.Caption, sample.Code)).ToArray();

    /// <summary>One concept's code in the stacks it is written for, before it gets the concept's shared scenario.</summary>
    private sealed record Sample(string Id, IReadOnlyList<string> StackKeys, string Language, string Caption, string Code);
}
