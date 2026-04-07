package com.cropcareai.backend.auth.mapper;

import com.cropcareai.backend.auth.model.UserAccount;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface UserMapper {
    UserAccount findById(@Param("id") Long id);
    UserAccount findByEmail(@Param("email") String email);
    List<UserAccount> findAll();
    int countByEmail(@Param("email") String email);
    int insert(UserAccount userAccount);
    int update(UserAccount userAccount);
    int deleteById(@Param("id") Long id);
}
