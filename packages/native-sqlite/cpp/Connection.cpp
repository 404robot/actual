#include "Connection.hpp"

#include <stdexcept>

namespace margelo::nitro::actualbudget::sqlite {

Connection::Connection(const std::string& path) {
  const int flags =
      SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX;
  if (sqlite3_open_v2(path.c_str(), &db_, flags, nullptr) != SQLITE_OK) {
    const std::string message =
        db_ != nullptr ? sqlite3_errmsg(db_) : "out of memory";
    sqlite3_close_v2(db_);
    db_ = nullptr;
    throw std::runtime_error("Could not open database: " + message);
  }
  sqlite3_extended_result_codes(db_, 1);
  // On by default in the build better-sqlite3 uses, but not in Apple's
  sqlite3_db_config(db_, SQLITE_DBCONFIG_ENABLE_FKEY, 1, nullptr);
  // The same wait better-sqlite3 uses on desktop
  sqlite3_busy_timeout(db_, 5000);
}

Connection::~Connection() { close(); }

sqlite3* Connection::get() const {
  if (db_ == nullptr) {
    throw std::runtime_error("The database connection is not open");
  }
  return db_;
}

void Connection::close() {
  if (db_ != nullptr) {
    sqlite3_close_v2(db_);
    db_ = nullptr;
  }
}

void Connection::throwError(const std::string& context) const {
  // The message comes first: loot-core recognises some errors by how it starts
  // or by the text in it (e.g. "no such table")
  throw std::runtime_error(std::string(sqlite3_errmsg(get())) + " (" +
                           context + ")");
}

} // namespace margelo::nitro::actualbudget::sqlite
