#include "HybridSqliteStatement.hpp"

#include <stdexcept>

namespace margelo::nitro::actualbudget::sqlite {

namespace {

// Leaves the statement ready for the next call however this one ends. A
// statement that is not reset keeps its read lock on the database.
class ResetOnExit {
public:
  explicit ResetOnExit(sqlite3_stmt* statement) : statement_(statement) {}
  ~ResetOnExit() {
    sqlite3_reset(statement_);
    sqlite3_clear_bindings(statement_);
  }
  ResetOnExit(const ResetOnExit&) = delete;
  ResetOnExit& operator=(const ResetOnExit&) = delete;

private:
  sqlite3_stmt* statement_;
};

SqlValue readColumn(sqlite3_stmt* statement, int index) {
  switch (sqlite3_column_type(statement, index)) {
  case SQLITE_INTEGER:
    return static_cast<double>(sqlite3_column_int64(statement, index));
  case SQLITE_FLOAT:
    return sqlite3_column_double(statement, index);
  case SQLITE_NULL:
    return margelo::nitro::NullType();
  default: {
    // SQLite asks for the text to be fetched before its length
    const auto* text =
        reinterpret_cast<const char*>(sqlite3_column_text(statement, index));
    const int length = sqlite3_column_bytes(statement, index);
    return text != nullptr ? std::string(text, length) : std::string();
  }
  }
}

} // namespace

HybridSqliteStatement::~HybridSqliteStatement() {
  sqlite3_finalize(statement_);
}

void HybridSqliteStatement::bind(const std::vector<SqlValue>& params) {
  const int expected = sqlite3_bind_parameter_count(statement_);
  if (static_cast<int>(params.size()) != expected) {
    throw std::runtime_error("Expected " + std::to_string(expected) +
                             " SQL parameters but got " +
                             std::to_string(params.size()));
  }
  for (int i = 0; i < expected; i++) {
    const SqlValue& value = params[i];
    int result;
    if (const auto* text = std::get_if<std::string>(&value)) {
      result = sqlite3_bind_text(statement_, i + 1, text->data(),
                                 static_cast<int>(text->size()),
                                 SQLITE_TRANSIENT);
    } else if (const auto* number = std::get_if<double>(&value)) {
      result = isWholeNumber(*number)
                   ? sqlite3_bind_int64(statement_, i + 1,
                                        static_cast<sqlite3_int64>(*number))
                   : sqlite3_bind_double(statement_, i + 1, *number);
    } else {
      result = sqlite3_bind_null(statement_, i + 1);
    }
    if (result != SQLITE_OK) {
      connection_->throwError("bind");
    }
  }
}

bool HybridSqliteStatement::step() {
  const int result = sqlite3_step(statement_);
  if (result == SQLITE_ROW) {
    return true;
  }
  if (result != SQLITE_DONE) {
    connection_->throwError(sqlite3_sql(statement_));
  }
  return false;
}

QueryResult HybridSqliteStatement::all(const std::vector<SqlValue>& params) {
  connection_->get(); // Throws when the database was closed
  const ResetOnExit reset(statement_);
  bind(params);

  // The first step comes before the columns are read: after a schema change it
  // recompiles the statement, and `SELECT *` can return different ones
  bool hasRow = step();
  const int columnCount = sqlite3_column_count(statement_);
  std::vector<std::string> columns;
  columns.reserve(columnCount);
  for (int i = 0; i < columnCount; i++) {
    columns.emplace_back(sqlite3_column_name(statement_, i));
  }

  std::vector<SqlValue> values;
  while (hasRow) {
    for (int i = 0; i < columnCount; i++) {
      values.push_back(readColumn(statement_, i));
    }
    hasRow = step();
  }
  return QueryResult(std::move(columns), std::move(values));
}

RunResult HybridSqliteStatement::run(const std::vector<SqlValue>& params) {
  sqlite3* db = connection_->get();
  const ResetOnExit reset(statement_);
  bind(params);

  const int changesBefore = sqlite3_total_changes(db);
  while (step()) {
  }
  // `sqlite3_changes` keeps the count of an earlier statement when this one
  // does not write
  const bool isWrite = sqlite3_total_changes(db) != changesBefore;
  return RunResult(
      isWrite ? static_cast<double>(sqlite3_changes(db)) : 0,
      static_cast<double>(sqlite3_last_insert_rowid(db)));
}

} // namespace margelo::nitro::actualbudget::sqlite
