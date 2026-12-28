#pragma once

#include <memory>
#include <mutex>
#include <string>

#include <sqlite3.h>

namespace margelo::nitro::actualbudget::sqlite {

// An open connection, shared by the database object and its statements.
//
// JavaScript frees objects in any order, so a statement can outlive the
// database it came from. `sqlite3_close_v2` allows for that: the connection
// lives on until the last statement is finalized.
class Connection {
public:
  explicit Connection(const std::string& path);
  ~Connection();

  Connection(const Connection&) = delete;
  Connection& operator=(const Connection&) = delete;

  // Throws when the database was closed
  sqlite3* get() const;
  void close();

  [[noreturn]] void throwError(const std::string& context) const;

private:
  sqlite3* db_ = nullptr;
};

} // namespace margelo::nitro::actualbudget::sqlite
