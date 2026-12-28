#include "HybridSqliteDatabase.hpp"

#include <exception>
#include <stdexcept>

#include "HybridSqliteStatement.hpp"

namespace margelo::nitro::actualbudget::sqlite {

namespace {

using ScalarFunction = std::function<SqlValue(const std::vector<SqlValue>&)>;

SqlValue readArgument(sqlite3_value* value) {
  switch (sqlite3_value_type(value)) {
  case SQLITE_INTEGER:
    return static_cast<double>(sqlite3_value_int64(value));
  case SQLITE_FLOAT:
    return sqlite3_value_double(value);
  case SQLITE_NULL:
    return margelo::nitro::NullType();
  default: {
    // SQLite asks for the text to be fetched before its length
    const auto* text =
        reinterpret_cast<const char*>(sqlite3_value_text(value));
    const int length = sqlite3_value_bytes(value);
    return text != nullptr ? std::string(text, length) : std::string();
  }
  }
}

// SQLite is C code: no exception may pass through it
void callFunction(sqlite3_context* context, int argCount,
                  sqlite3_value** args) noexcept {
  const auto* fn = static_cast<ScalarFunction*>(sqlite3_user_data(context));
  try {
    std::vector<SqlValue> values;
    values.reserve(argCount);
    for (int i = 0; i < argCount; i++) {
      values.push_back(readArgument(args[i]));
    }

    const SqlValue result = (*fn)(values);
    if (const auto* text = std::get_if<std::string>(&result)) {
      sqlite3_result_text(context, text->data(),
                          static_cast<int>(text->size()), SQLITE_TRANSIENT);
    } else if (const auto* number = std::get_if<double>(&result)) {
      if (isWholeNumber(*number)) {
        sqlite3_result_int64(context, static_cast<sqlite3_int64>(*number));
      } else {
        sqlite3_result_double(context, *number);
      }
    } else {
      sqlite3_result_null(context);
    }
  } catch (const std::exception& error) {
    sqlite3_result_error(context, error.what(), -1);
  } catch (...) {
    sqlite3_result_error(context, "Unknown error in SQL function", -1);
  }
}

void freeFunction(void* fn) { delete static_cast<ScalarFunction*>(fn); }

} // namespace

std::shared_ptr<HybridSqliteStatementSpec>
HybridSqliteDatabase::prepare(const std::string& sql) {
  sqlite3_stmt* statement = nullptr;
  if (sqlite3_prepare_v3(connection_->get(), sql.c_str(),
                         static_cast<int>(sql.size()) + 1, 0, &statement,
                         nullptr) != SQLITE_OK) {
    connection_->throwError(sql);
  }
  if (statement == nullptr) {
    throw std::runtime_error("The supplied SQL contains no statements");
  }
  return std::make_shared<HybridSqliteStatement>(connection_, statement);
}

void HybridSqliteDatabase::exec(const std::string& sql) {
  if (sqlite3_exec(connection_->get(), sql.c_str(), nullptr, nullptr,
                   nullptr) != SQLITE_OK) {
    connection_->throwError("exec");
  }
}

void HybridSqliteDatabase::createFunction(const std::string& name,
                                          double argCount,
                                          const ScalarFunction& fn) {
  // SQLite calls `freeFunction` when the connection closes, and also when
  // registering fails
  if (sqlite3_create_function_v2(
          connection_->get(), name.c_str(), static_cast<int>(argCount),
          SQLITE_UTF8 | SQLITE_DETERMINISTIC, new ScalarFunction(fn),
          callFunction, nullptr, nullptr, freeFunction) != SQLITE_OK) {
    connection_->throwError(name);
  }
}

void HybridSqliteDatabase::close() { connection_->close(); }

} // namespace margelo::nitro::actualbudget::sqlite
