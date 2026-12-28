#pragma once

#include "Connection.hpp"
#include "HybridSqliteStatementSpec.hpp"
#include "SqlValue.hpp"

namespace margelo::nitro::actualbudget::sqlite {

class HybridSqliteStatement : public HybridSqliteStatementSpec {
public:
  // Takes ownership of the statement
  HybridSqliteStatement(std::shared_ptr<Connection> connection,
                        sqlite3_stmt* statement)
      : HybridObject(TAG), connection_(std::move(connection)),
        statement_(statement) {}
  ~HybridSqliteStatement() override;

  QueryResult all(const std::vector<SqlValue>& params) override;
  RunResult run(const std::vector<SqlValue>& params) override;

private:
  void bind(const std::vector<SqlValue>& params);
  // Returns whether there is a row to read
  bool step();

  std::shared_ptr<Connection> connection_;
  sqlite3_stmt* statement_;
};

} // namespace margelo::nitro::actualbudget::sqlite
