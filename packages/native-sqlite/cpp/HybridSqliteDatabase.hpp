#pragma once

#include "Connection.hpp"
#include "HybridSqliteDatabaseSpec.hpp"
#include "SqlValue.hpp"

namespace margelo::nitro::actualbudget::sqlite {

class HybridSqliteDatabase : public HybridSqliteDatabaseSpec {
public:
  explicit HybridSqliteDatabase(std::shared_ptr<Connection> connection)
      : HybridObject(TAG), connection_(std::move(connection)) {}

  std::shared_ptr<HybridSqliteStatementSpec>
  prepare(const std::string& sql) override;
  void exec(const std::string& sql) override;
  void createFunction(
      const std::string& name, double argCount,
      const std::function<SqlValue(const std::vector<SqlValue>&)>& fn) override;
  void close() override;

private:
  std::shared_ptr<Connection> connection_;
};

} // namespace margelo::nitro::actualbudget::sqlite
